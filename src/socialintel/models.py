"""Modelli dati normalizzati.

Ogni connettore (Meta Ad Library, Instagram Graph, TikTok, provider terzi)
produce oggetti di queste classi, cosi' il layer di analisi e' indipendente
dalla fonte. Il campo `raw` conserva sempre la risposta originale: serve per
il debug e per estrarre in futuro campi che oggi non mappiamo.
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
from typing import Any


# --------------------------------------------------------------------------
# Utility di parsing condivise
# --------------------------------------------------------------------------

def parse_datetime(value: Any) -> datetime | None:
    """Converte i formati di data restituiti dalle varie API in datetime UTC.

    Gestisce: datetime gia' pronti, epoch in secondi (int/float o stringa
    numerica), ISO 8601 con 'Z' o con offset. Ritorna None se non riconosciuto,
    perche' per noi un dato mancante e' preferibile a una data inventata.
    """
    if value is None or value == "":
        return None
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    if isinstance(value, (int, float)):
        return datetime.fromtimestamp(value, tz=timezone.utc)

    text = str(value).strip()
    if text.isdigit():
        return datetime.fromtimestamp(int(text), tz=timezone.utc)

    # Le API Meta usano p.es. "2026-04-01T00:00:00+0000" (offset senza ':')
    candidate = text.replace("Z", "+00:00")
    candidate = re.sub(r"([+-]\d{2})(\d{2})$", r"\1:\2", candidate)
    for fmt in (None, "%Y-%m-%d", "%Y-%m-%d %H:%M:%S"):
        try:
            dt = datetime.fromisoformat(candidate) if fmt is None else datetime.strptime(text, fmt)
        except ValueError:
            continue
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    return None


_SUFFIXES = {"k": 1_000, "m": 1_000_000, "b": 1_000_000_000}


def _to_int(value: Any) -> int | None:
    """Converte in intero valori come 1234, "1.234", "1,234", "12K", "12.5K".

    Attenzione al punto: in "1.234" e' un separatore di migliaia, in "12.5K" e'
    un separatore decimale. Discriminiamo sulla presenza del suffisso.
    """
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return int(value)

    text = str(value).strip().lower().replace(" ", "").replace(" ", "")
    if not text:
        return None

    multiplier = 1
    if text[-1] in _SUFFIXES:
        multiplier = _SUFFIXES[text[-1]]
        text = text[:-1]
        # Con suffisso, "." e "," sono separatori decimali: 12,5k == 12.5k
        text = text.replace(",", ".")
    else:
        # Senza suffisso sono separatori di migliaia: 1.234 == 1,234 == 1234
        text = text.replace(",", "").replace(".", "")

    try:
        return int(float(text) * multiplier)
    except ValueError:
        return None


def extract_hashtags(text: str | None) -> list[str]:
    """Estrae gli hashtag in minuscolo, senza duplicati e in ordine di apparizione."""
    if not text:
        return []
    found = re.findall(r"#([A-Za-z0-9_À-ɏ]+)", text)
    seen: dict[str, None] = {}
    for tag in found:
        seen.setdefault(tag.lower(), None)
    return list(seen)


# --------------------------------------------------------------------------
# Entita'
# --------------------------------------------------------------------------

@dataclass
class Competitor:
    """Un competitor da monitorare, con i suoi identificativi per piattaforma."""

    slug: str                      # identificativo interno, es. "nike"
    name: str
    instagram_username: str | None = None
    tiktok_username: str | None = None
    meta_page_ids: list[str] = field(default_factory=list)
    # Termini usati sulla Ad Library quando non conosciamo la page_id
    ad_search_terms: list[str] = field(default_factory=list)
    countries: list[str] = field(default_factory=lambda: ["IT"])
    tags: list[str] = field(default_factory=list)

    def __post_init__(self) -> None:
        self.slug = self.slug.strip().lower()
        for attr in ("instagram_username", "tiktok_username"):
            value = getattr(self, attr)
            if value:
                setattr(self, attr, value.strip().lstrip("@").lower())


@dataclass
class AdCreative:
    """Una inserzione pubblicitaria osservata in una ad library pubblica."""

    platform: str                  # "meta" | "tiktok"
    ad_id: str
    competitor_slug: str
    advertiser_name: str | None = None
    advertiser_id: str | None = None
    body: str | None = None        # testo principale
    title: str | None = None
    link_caption: str | None = None
    landing_url: str | None = None
    cta_type: str | None = None
    media_type: str | None = None  # "image" | "video" | "carousel" | "unknown"
    snapshot_url: str | None = None
    publisher_platforms: list[str] = field(default_factory=list)
    countries: list[str] = field(default_factory=list)
    languages: list[str] = field(default_factory=list)
    start_time: datetime | None = None
    stop_time: datetime | None = None
    is_active: bool = True
    # Presenti solo per gli annunci politici/social issue: per le ads
    # commerciali Meta non pubblica ne' spesa ne' impression.
    impressions_lower: int | None = None
    impressions_upper: int | None = None
    spend_lower: int | None = None
    spend_upper: int | None = None
    currency: str | None = None
    # Popolati dallo storage: quando l'abbiamo vista noi la prima/ultima volta
    first_seen: datetime | None = None
    last_seen: datetime | None = None
    raw: dict[str, Any] = field(default_factory=dict)

    @property
    def text(self) -> str:
        """Tutto il testo pubblicitario concatenato, per le analisi linguistiche."""
        return " ".join(p for p in (self.title, self.body, self.link_caption) if p)


@dataclass
class OrganicPost:
    """Un contenuto organico (post/reel/video) di un competitor."""

    platform: str                  # "instagram" | "tiktok" | ...
    post_id: str
    competitor_slug: str
    author: str | None = None
    url: str | None = None
    caption: str | None = None
    media_type: str | None = None  # "image" | "video" | "carousel" | "reel"
    posted_at: datetime | None = None
    likes: int | None = None
    comments: int | None = None
    shares: int | None = None
    saves: int | None = None
    views: int | None = None
    followers_at_capture: int | None = None
    raw: dict[str, Any] = field(default_factory=dict)

    @property
    def hashtags(self) -> list[str]:
        return extract_hashtags(self.caption)

    @property
    def interactions(self) -> int:
        """Somma delle interazioni note. I campi assenti valgono 0, non fanno saltare il calcolo."""
        return sum(v for v in (self.likes, self.comments, self.shares, self.saves) if v)


@dataclass
class CreativeBrief:
    """Il deliverable: un brief operativo per una nuova ad su Meta."""

    competitor_slug: str
    angle: str                     # l'angolo di comunicazione individuato
    hook: str                      # prima riga / gancio suggerito
    primary_text: str
    headline: str
    cta_type: str
    media_format: str              # "video" | "image" | "carousel"
    evidence: list[str] = field(default_factory=list)   # perche' lo proponiamo
    source_refs: list[str] = field(default_factory=list)  # ad_id / post_id di origine
    confidence: float = 0.0        # 0..1

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)

    def to_json(self) -> str:
        return json.dumps(self.to_dict(), ensure_ascii=False, indent=2)


__all__ = [
    "AdCreative",
    "Competitor",
    "CreativeBrief",
    "OrganicPost",
    "extract_hashtags",
    "parse_datetime",
    "_to_int",
]
