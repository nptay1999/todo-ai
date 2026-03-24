#!/bin/bash

INPUT=$(cat)
FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // .tool_input.path // ""')

SENSITIVE_PATTERNS=(
  "\.env$"
  "\.env\."
  "\.env\.local"
  "\.env\.production"
  "\.env\.staging"
  "\.env\.development"
  "\.pem$"
  "\.key$"
  "\.p12$"
  "\.pfx$"
  "id_rsa"
  "id_ed25519"
  "id_ecdsa"
  "\.secret"
  "secrets\.json"
  "credentials\.json"
  "serviceaccount\.json"
)

for pattern in "${SENSITIVE_PATTERNS[@]}"; do
  if echo "$FILE_PATH" | grep -qE "$pattern"; then
    echo "BLOCKED: '$FILE_PATH' matches sensitive file pattern '$pattern'. You do not have permission to read this file." >&2
    exit 2
  fi
done

exit 0
