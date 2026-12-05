#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# MahaCommute · MetroPulse AI — Automated Google Cloud Run Deployment Script
# Target Project : gdp-event-dwwiy5
# Target Region  : asia-south1
# ==============================================================================

PROJECT_ID="${PROJECT_ID:-gdp-event-dwwiy5}"
REGION="${REGION:-asia-south1}"
REPO_NAME="${REPO_NAME:-urban-mobility-repo}"
IMAGE_TAG="${IMAGE_TAG:-$(date +%Y%m%d-%H%M%S)}"

BACKEND_SA="urban-mobility-backend-sa"
FRONTEND_SA="urban-mobility-frontend-sa"

echo "==> [1/7] Configuring gcloud project & region (${PROJECT_ID} / ${REGION})..."
gcloud config set project "${PROJECT_ID}" >/dev/null
gcloud config set run/region "${REGION}" >/dev/null

ACTIVE_ACCOUNT="$(gcloud auth list --filter=status:ACTIVE --format='value(account)' | head -n1 || true)"
if [[ -z "${ACTIVE_ACCOUNT}" ]]; then
  echo "ERROR: No active gcloud authentication found. Run 'gcloud auth login' first."
  exit 1
fi
echo "    Authenticated as: ${ACTIVE_ACCOUNT}"

echo "==> [2/7] Verifying billing status (will not modify billing account)..."
BILLING_ENABLED="$(gcloud billing projects describe "${PROJECT_ID}" --format='value(billingEnabled)' 2>/dev/null || echo 'unknown')"
echo "    Billing enabled: ${BILLING_ENABLED}"
if [[ "${BILLING_ENABLED}" == "False" ]]; then
  echo "ERROR: Billing is disabled on project ${PROJECT_ID}."
  exit 1
fi

echo "==> [3/7] Enabling required Google Cloud APIs (minimal cost-safe set)..."
gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  iam.googleapis.com \
  --project="${PROJECT_ID}"

echo "==> [4/7] Ensuring Artifact Registry repository exists..."
if ! gcloud artifacts repositories describe "${REPO_NAME}" --location="${REGION}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud artifacts repositories create "${REPO_NAME}" \
    --repository-format=docker \
    --location="${REGION}" \
    --description="Docker images for MahaCommute Urban Mobility hackathon app" \
    --project="${PROJECT_ID}"
else
  echo "    Repository ${REPO_NAME} already exists."
fi

echo "==> [5/7] Configuring least-privilege IAM service accounts..."
ensure_sa() {
  local sa_name="$1"
  local display_name="$2"
  if ! gcloud iam service-accounts describe "${sa_name}@${PROJECT_ID}.iam.gserviceaccount.com" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    gcloud iam service-accounts create "${sa_name}" \
      --display-name="${display_name}" \
      --project="${PROJECT_ID}"
  fi
}

ensure_sa "${BACKEND_SA}" "Urban Mobility Backend Runtime SA"
ensure_sa "${FRONTEND_SA}" "Urban Mobility Frontend Runtime SA"

PROJECT_NUMBER="$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')"
CLOUDBUILD_SA="${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com"
COMPUTE_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"

# Grant Cloud Build & default build SA permissions to push images & deploy Cloud Run
for build_sa in "${CLOUDBUILD_SA}" "${COMPUTE_SA}"; do
  for role in roles/run.admin roles/iam.serviceAccountUser roles/artifactregistry.writer roles/logging.logWriter; do
    gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
      --member="serviceAccount:${build_sa}" \
      --role="${role}" \
      --condition=None \
      --quiet >/dev/null || true
  done
done

echo "==> [6/7] Configuring Google Secret Manager secrets..."
upsert_secret() {
  local secret_name="$1"
  local secret_value="$2"
  if ! gcloud secrets describe "${secret_name}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    gcloud secrets create "${secret_name}" --replication-policy="automatic" --project="${PROJECT_ID}"
  fi
  if [[ -n "${secret_value}" ]]; then
    printf "%s" "${secret_value}" | gcloud secrets versions add "${secret_name}" --data-file=- --project="${PROJECT_ID}" >/dev/null
    echo "    Added new version to secret: ${secret_name}"
  fi
  gcloud secrets add-iam-policy-binding "${secret_name}" \
    --member="serviceAccount:${BACKEND_SA}@${PROJECT_ID}.iam.gserviceaccount.com" \
    --role="roles/secretmanager.secretAccessor" \
    --project="${PROJECT_ID}" \
    --quiet >/dev/null
}

# Prompt for GEMINI_API_KEY only if secret has no versions and env var is not set
GEMINI_SECRET_VAL="${GEMINI_API_KEY:-}"
if [[ -z "${GEMINI_SECRET_VAL}" ]]; then
  if ! gcloud secrets versions list gemini-api-key --limit=1 --project="${PROJECT_ID}" --format='value(name)' 2>/dev/null | grep -q .; then
    read -r -s -p "Enter GEMINI_API_KEY (leave blank to run with deterministic AI fallback): " GEMINI_SECRET_VAL
    echo ""
    GEMINI_SECRET_VAL="${GEMINI_SECRET_VAL:-DISABLED_USE_FALLBACK}"
  fi
fi
upsert_secret "gemini-api-key" "${GEMINI_SECRET_VAL}"

# Generate random 32-byte KYC_HMAC_SECRET automatically if secret has no versions and env var is not set
KYC_SECRET_VAL="${KYC_HMAC_SECRET:-}"
if [[ -z "${KYC_SECRET_VAL}" ]]; then
  if ! gcloud secrets versions list kyc-hmac-secret --limit=1 --project="${PROJECT_ID}" --format='value(name)' 2>/dev/null | grep -q .; then
    KYC_SECRET_VAL="$(python3 -c 'import secrets; print(secrets.token_hex(32))' 2>/dev/null || openssl rand -hex 32)"
  fi
fi
upsert_secret "kyc-hmac-secret" "${KYC_SECRET_VAL}"

echo "==> [7/7] Submitting build & deploy pipeline to Google Cloud Build..."
gcloud builds submit \
  --config=cloudbuild.yaml \
  --region="${REGION}" \
  --substitutions="_REGION=${REGION},_REPO=${REPO_NAME},_TAG=${IMAGE_TAG}" \
  --project="${PROJECT_ID}" \
  .

BACKEND_URL="$(gcloud run services describe urban-mobility-backend --region="${REGION}" --project="${PROJECT_ID}" --format='value(status.url)')"
FRONTEND_URL="$(gcloud run services describe urban-mobility-frontend --region="${REGION}" --project="${PROJECT_ID}" --format='value(status.url)')"

echo ""
echo "=============================================================================="
echo " Deployment Complete! Verifying live endpoints..."
echo "=============================================================================="
echo " Frontend URL : ${FRONTEND_URL}"
echo " Backend URL  : ${BACKEND_URL}"
echo " API Docs URL : ${BACKEND_URL}/docs"
echo ""
curl -fsS "${BACKEND_URL}/api/health" && echo ""
curl -fsS "${FRONTEND_URL}/healthz" && echo ""
echo "=============================================================================="
