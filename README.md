# AgriVision AI

Plateforme intelligente d'aide a la decision agricole — Stack : **React.js + FastAPI + PostgreSQL/PostGIS**

Ce depot correspond a la **Phase 1 a 4** du plan de developpement du document de conception :
authentification, gestion des parcelles, calcul NDVI (Sentinel-2), calcul des besoins en eau
(FAO-56 Penman-Monteith) et predictions IA (structure prete, modeles a entrainer).

## Structure

```
agrivision-ai/
├── backend/          # API FastAPI (Python)
│   ├── app/
│   │   ├── main.py           # point d'entree
│   │   ├── models.py         # modeles SQLAlchemy (8 tables du doc)
│   │   ├── schemas.py        # schemas Pydantic
│   │   ├── auth.py           # JWT + hashing
│   │   ├── routers/          # endpoints par module
│   │   └── services/         # logique metier (NDVI, FAO-56, meteo)
│   └── requirements.txt
└── frontend/          # Interface React (Vite + Tailwind)
    └── src/
        ├── pages/             # une page par interface du document
        ├── components/        # Sidebar, PrivateRoute
        ├── context/           # AuthContext (JWT)
        └── api/                # client axios
```

## Demarrage — Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate          # Windows : venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# -> editer .env avec l'URL de ta base PostgreSQL

# Pre-requis PostgreSQL : activer PostGIS
# CREATE EXTENSION postgis;

uvicorn app.main:app --reload --port 8000
```

L'API est disponible sur `http://localhost:8000`, doc interactive sur `http://localhost:8000/docs`.

## Demarrage — Frontend

```bash
cd frontend
npm install
npm run dev
```

Le frontend tourne sur `http://localhost:5173` et pointe vers l'API sur le port 8000
(modifiable dans `src/api/client.js`).

## Ce qui est fonctionnel des maintenant

| Module (doc) | Statut |
|---|---|
| Module 0 — Authentification (JWT) | ✅ Fonctionnel |
| Module 0 — Tableau de bord | ✅ Fonctionnel |
| Module 1 — Parcelles + carte Leaflet | ✅ Fonctionnel |
| Module 1 — NDVI (calcul + historique) | ✅ Fonctionnel (donnee Sentinel-2 en stub, cf. ci-dessous) |
| Module 2 — Irrigation (FAO-56) | ✅ Fonctionnel |
| Module 3 — Predictions IA | ⚠️ Endpoints operationnels, logique heuristique en attendant l'entrainement des modeles Random Forest / XGBoost |
| Module 4 — Identification plantes / maladies | ⛔ Non implemente (optionnel V1, prevu Phase 5) |
| Module 5 — Alertes | ✅ Structure BDD + endpoints prets ; declenchement automatique a brancher |
| Module 6 — Historique | ✅ Couvert par les endpoints NDVI/irrigation/predictions existants |
| Module 7 — Parametres | ✅ Fonctionnel (mode sombre, langue — cote frontend) |

## A brancher pour aller plus loin

1. **Sentinel-2 reel** : `app/services/ndvi_service.py::fetch_sentinel2_ndvi_stub` retourne
   une valeur simulee. A remplacer par un appel a Sentinel Hub / Copernicus Data Space.
2. **Modeles ML entraines** : `app/routers/predictions.py` utilise une heuristique simple.
   A remplacer par des modeles Random Forest / XGBoost entraines sur l'historique reel
   (cf. section 5.4 du document de conception).
3. **Alembic** : pour les migrations de BDD en production (actuellement `create_all` au demarrage).
4. **Module 4 (YOLOv8 / detection maladies)** : prevu pour la Phase 5, pas encore implemente.
