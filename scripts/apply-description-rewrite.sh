#!/usr/bin/env bash
# Write the 66 rewritten product descriptions through the site's own admin API.
#
# Why: the batch-3 copy put a lead-time claim in 66 product descriptions
# ("Flexible MOQ, 15-20-day lead time" and similar). The site's policy in
# src/lib/supply-policy.ts says Samples 3-5 days - Production 10-18 business
# days, and the description is rendered visibly under the H1, so 60 of those
# 66 pages contradicted their own FAQ.
#
# The replacement descriptions say something true and product-specific
# instead. Lead time is left in one place on the page: the FAQ, which quotes
# the same policy. Only `description` is written — the admin API merges the
# body into the existing row, so every other column is untouched.
#
# The site is served from Vercel and its edge addresses are intermittently
# unreachable from this network, so every request pins a working address.
#
# Usage:  bash scripts/apply-description-rewrite.sh
set -uo pipefail

SITE="https://www.maxcustomacrylics.com"
HOST="www.maxcustomacrylics.com"
MAP=".tmp/new-descriptions.json"
COOKIE=".tmp/cookies-desc.txt"

IP=""
for candidate in 66.33.60.34 76.76.21.164 76.76.21.21 66.33.60.129; do
  code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 20 \
    --resolve "$HOST:443:$candidate" "$SITE/en/products")
  if [ "$code" = "200" ]; then IP="$candidate"; break; fi
done
if [ -z "$IP" ]; then echo "找不到可用的 edge 地址"; exit 1; fi
echo "edge: $IP"

PW=$(grep -E '^\s*ADMIN_PASSWORD\s*=' .env.local | head -1 | sed -E 's/.*=\s*["'"'"']?//; s/["'"'"']?\s*$//')
code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 40 --resolve "$HOST:443:$IP" \
  -c "$COOKIE" -H "Content-Type: application/json" \
  -d "{\"password\":\"$PW\"}" "$SITE/api/admin/auth")
if [ "$code" != "200" ]; then echo "登录失败 HTTP $code"; exit 1; fi
echo "logged in"

rm -rf .tmp/put-bodies && mkdir -p .tmp/put-bodies
node -e '
const fs=require("fs");
const m=JSON.parse(fs.readFileSync(".tmp/new-descriptions.json","utf8"));
for(const [s,d] of Object.entries(m)){
  fs.writeFileSync(".tmp/put-bodies/"+encodeURIComponent(s)+".json", JSON.stringify({description:d}));
}
'
echo "待写: $(ls .tmp/put-bodies | wc -l) 条"

ok=0; fail=0
for f in .tmp/put-bodies/*.json; do
  slug=$(python -c "import sys,urllib.parse;print(urllib.parse.unquote(sys.argv[1]))" "$(basename "$f" .json)")
  enc=$(python -c "import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))" "$slug")
  code=$(curl -s --max-time 45 --resolve "$HOST:443:$IP" -b "$COOKIE" \
    -X PUT -H "Content-Type: application/json" --data-binary "@$f" \
    "$SITE/api/admin/products/$enc" -o /dev/null -w "%{http_code}")
  if [ "$code" = "200" ]; then ok=$((ok+1)); else fail=$((fail+1)); echo "  ✗ $slug HTTP $code"; fi
done
echo "成功 $ok 条，失败 $fail 条"
