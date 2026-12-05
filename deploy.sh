#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# MahaCommute · MetroPulse AI — Automated Google Cloud Run Deployment Script
# Uses active Cloud Shell project by default (override with PROJECT_ID=...)
# ==============================================================================

ACTIVE_DEFAULT_PROJECT="$(gcloud config get-value project 2>/dev/null || true)"
if [[ -z "${ACTIVE_DEFAULT_PROJECT}" || "${ACTIVE_DEFAULT_PROJECT}" == "(unset)" ]]; then
  ACTIVE_DEFAULT_PROJECT="gdp-event-2symuc"
fi
PROJECT_ID="${PROJECT_ID:-${ACTIVE_DEFAULT_PROJECT}}"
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

echo "==> [2/7] Verifying project access & billing status (will not modify billing account)..."
if ! gcloud projects describe "${PROJECT_ID}" --format='value(projectId)' >/dev/null 2>&1; then
  echo "ERROR: Account ${ACTIVE_ACCOUNT} cannot access project '${PROJECT_ID}'."
  echo "Available projects for your account:"
  gcloud projects list --format='table(projectId,name)' || true
  echo "Re-run with: PROJECT_ID=<your-project-id> ./deploy.sh"
  exit 1
fi
BILLING_ENABLED="$(gcloud billing projects describe "${PROJECT_ID}" --format='value(billingEnabled)' 2>/dev/null || echo 'unknown')"
echo "    Billing enabled: ${BILLING_ENABLED}"
if [[ "${BILLING_ENABLED}" == "False" ]]; then
  echo "ERROR: Billing is disabled on project ${PROJECT_ID}."
  exit 1
fi

echo "==> [3/7] Checking & enabling required Google Cloud APIs..."
REQUIRED_APIS=(
  run.googleapis.com
  cloudbuild.googleapis.com
  artifactregistry.googleapis.com
  secretmanager.googleapis.com
  iam.googleapis.com
)
ENABLED_APIS="$(gcloud services list --enabled --project="${PROJECT_ID}" --format='value(config.name)' 2>/dev/null || true)"
MISSING_APIS=()
for api in "${REQUIRED_APIS[@]}"; do
  if ! grep -qx "${api}" <<< "${ENABLED_APIS}"; then
    MISSING_APIS+=("${api}")
  fi
done
if [[ ${#MISSING_APIS[@]} -gt 0 ]]; then
  gcloud services enable "${MISSING_APIS[@]}" --project="${PROJECT_ID}" || {
    echo "WARNING: Could not enable some APIs (${MISSING_APIS[*]}). Continuing in case they are pre-enabled."
  }
else
  echo "    All required APIs are already enabled."
fi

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

echo "==> [5/7] Configuring IAM service accounts..."
PROJECT_NUMBER="$(gcloud projects describe "${PROJECT_ID}" --format='value(projectNumber)')"
CLOUDBUILD_SA="${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com"
COMPUTE_SA="${PROJECT_NUMBER}-compute@developer.gserviceaccount.com"

ensure_sa() {
  local sa_name="$1"
  local display_name="$2"
  local sa_email="${sa_name}@${PROJECT_ID}.iam.gserviceaccount.com"
  if gcloud iam service-accounts describe "${sa_email}" --project="${PROJECT_ID}" >/dev/null 2>&1; then
    echo "${sa_email}"
    return 0
  fi
  if gcloud iam service-accounts create "${sa_name}" \
    --display-name="${display_name}" \
    --project="${PROJECT_ID}" >/dev/null 2>&1; then
    echo "${sa_email}"
    return 0
  fi
  echo ""
  return 0
}

BACKEND_SA_EMAIL="$(ensure_sa "${BACKEND_SA}" "Urban Mobility Backend Runtime SA")"
FRONTEND_SA_EMAIL="$(ensure_sa "${FRONTEND_SA}" "Urban Mobility Frontend Runtime SA")"

if [[ -z "${BACKEND_SA_EMAIL}" || -z "${FRONTEND_SA_EMAIL}" ]]; then
  echo "    Note: Custom service account creation restricted; using Cloud Run default runtime SA (${COMPUTE_SA})."
  SECRET_READER_SA="${COMPUTE_SA}"
else
  echo "    Using dedicated service accounts: ${BACKEND_SA_EMAIL}, ${FRONTEND_SA_EMAIL}"
  SECRET_READER_SA="${BACKEND_SA_EMAIL}"
fi

# Grant Cloud Build & default build SA permissions to push images & deploy Cloud Run
for build_sa in "${CLOUDBUILD_SA}" "${COMPUTE_SA}"; do
  for role in roles/run.admin roles/iam.serviceAccountUser roles/artifactregistry.writer roles/logging.logWriter; do
    gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
      --member="serviceAccount:${build_sa}" \
      --role="${role}" \
      --condition=None \
      --quiet >/dev/null 2>&1 || true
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
    --member="serviceAccount:${SECRET_READER_SA}" \
    --role="roles/secretmanager.secretAccessor" \
    --project="${PROJECT_ID}" \
    --quiet >/dev/null 2>&1 || {
      echo "WARNING: Could not bind secretmanager.secretAccessor on ${secret_name} for ${SECRET_READER_SA}."
    }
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
  --substitutions="_REGION=${REGION},_REPO=${REPO_NAME},_TAG=${IMAGE_TAG},_BACKEND_SA=${BACKEND_SA_EMAIL},_FRONTEND_SA=${FRONTEND_SA_EMAIL}" \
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
