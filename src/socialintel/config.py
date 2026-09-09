"""Configurazione: credenziali da variabili d'ambiente, competitor da YAML.

Regola: i segreti stanno SOLO nell'ambiente (o in un .env non versionato),
mai nel file dei competitor, che invece e' condivisibile con il cliente.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml

from .models import Competitor


def load_dotenv(path: str | Path = ".env") -> None:
    """Carica un .env minimale nell'ambiente, senza sovrascrivere quanto gia' definito.

    Volutamente semplice: `KEY=value`, righe vuote e `#` ignorate, apici
    opzionali. Evita una dipendenza in piu' per una funzione di dieci righe.
    """
    file = Path(path)
    if not file.is_file():
        return
    for line in file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


@dataclass
class Settings:
    """Tutte le credenziali e i parametri globali, letti dall'ambiente."""

    # Meta / Facebook
    meta_access_token: str | None = None
    meta_api_version: str = "v21.0"
    meta_ad_account_id: str | None = None   # formato "act_123456789"
    meta_page_id: str | None = None
    instagram_user_id: str | None = None    # IG User ID business per business_discovery

    # TikTok Commercial Content API (richiede approvazione)
    tiktok_client_key: str | None = None
    tiktok_client_secret: str | None = None

    # Provider dati terzo (Apify) per l'organico
    apify_token: str | None = None

    # Comportamento
    database_path: str = "data/socialintel.db"
    request_timeout: int = 30
    max_retries: int = 4
    rate_limit_per_minute: int = 60
    default_countries: list[str] = field(default_factory=lambda: ["IT"])

    @classmethod
    def from_env(cls, env: dict[str, str] | None = None) -> "Settings":
        env = dict(os.environ if env is None else env)

        def _int(key: str, default: int) -> int:
            try:
                return int(env.get(key, "") or default)
            except ValueError:
                return default

        countries = [c.strip().upper() for c in env.get("DEFAULT_COUNTRIES", "IT").split(",") if c.strip()]
        return cls(
            meta_access_token=env.get("META_ACCESS_TOKEN") or None,
            meta_api_version=env.get("META_API_VERSION") or "v21.0",
            meta_ad_account_id=env.get("META_AD_ACCOUNT_ID") or None,
            meta_page_id=env.get("META_PAGE_ID") or None,
            instagram_user_id=env.get("INSTAGRAM_USER_ID") or None,
            tiktok_client_key=env.get("TIKTOK_CLIENT_KEY") or None,
            tiktok_client_secret=env.get("TIKTOK_CLIENT_SECRET") or None,
            apify_token=env.get("APIFY_TOKEN") or None,
            database_path=env.get("DATABASE_PATH") or "data/socialintel.db",
            request_timeout=_int("REQUEST_TIMEOUT", 30),
            max_retries=_int("MAX_RETRIES", 4),
            rate_limit_per_minute=_int("RATE_LIMIT_PER_MINUTE", 60),
            default_countries=countries or ["IT"],
        )


def load_competitors(path: str | Path) -> list[Competitor]:
    """Legge il file YAML dei competitor.

    Formato atteso:

        competitors:
          - slug: nike
            name: Nike
            instagram_username: nike
            tiktok_username: nike
            meta_page_ids: ["15087023444"]
            ad_search_terms: ["Nike"]
            countries: ["IT"]
            tags: ["sportswear"]
    """
    file = Path(path)
    if not file.is_file():
        raise FileNotFoundError(f"File competitor non trovato: {file}")

    data: Any = yaml.safe_load(file.read_text(encoding="utf-8")) or {}
    rows = data.get("competitors") if isinstance(data, dict) else data
    if not isinstance(rows, list):
        raise ValueError("Il file competitor deve contenere una lista sotto la chiave 'competitors'.")

    competitors: list[Competitor] = []
    seen: set[str] = set()
    for index, row in enumerate(rows):
        if not isinstance(row, dict):
            raise ValueError(f"Voce competitor #{index + 1} non valida: attesa una mappa YAML.")
        if not row.get("slug") or not row.get("name"):
            raise ValueError(f"Voce competitor #{index + 1}: 'slug' e 'name' sono obbligatori.")
        competitor = Competitor(
            slug=str(row["slug"]),
            name=str(row["name"]),
            instagram_username=row.get("instagram_username"),
            tiktok_username=row.get("tiktok_username"),
            meta_page_ids=[str(p) for p in row.get("meta_page_ids", []) or []],
            ad_search_terms=[str(t) for t in row.get("ad_search_terms", []) or []],
            countries=[str(c).upper() for c in row.get("countries", []) or []] or ["IT"],
            tags=[str(t) for t in row.get("tags", []) or []],
        )
        if competitor.slug in seen:
            raise ValueError(f"Slug competitor duplicato: '{competitor.slug}'.")
        seen.add(competitor.slug)
        competitors.append(competitor)
    return competitors


__all__ = ["Settings", "load_competitors", "load_dotenv"]
