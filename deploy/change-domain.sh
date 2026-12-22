#!/usr/bin/env bash
# Run ON THE SERVER: bash /opt/askforfreelance/deploy/change-domain.sh booking.kriviai.in free.pratishthabridal.in
# Moves AskForFreelance to a new domain: nginx site + HTTPS for NEW, PUBLIC_URL in .env, restart,
# and the OLD domain only redirects to NEW. Touches nothing else (other sites, mail, containers).
set -euo pipefail
NEW=${1:?new domain}
OLD=${2:-}
PORT=8097
APP_DIR=/opt/askforfreelance
say() { echo; echo "== $*"; }

say "1/5 DNS check for $NEW"
MYIPS=$(hostname -I)
DNSIP=$(getent ahostsv4 "$NEW" | awk '{print $1; exit}' || true)
echo "server: $MYIPS   $NEW → ${DNSIP:-not found}"
if [ -z "$DNSIP" ] || ! grep -qw "$DNSIP" <<<"$MYIPS $(curl -s4 --max-time 5 https://api.ipify.org || true)"; then
  echo "STOP: $NEW does not point to this server yet. Set the A record to this server's IP, wait 5-10 min, run again."
  exit 1
fi

say "2/5 nginx site for $NEW"
SITE=/etc/nginx/sites-available/$NEW
if [ ! -f "$SITE" ]; then
  sed "s/free\.pratishthabridal\.in/$NEW/g" "$APP_DIR/deploy/nginx-free.pratishthabridal.in.conf" > "$SITE"
  ln -sf "$SITE" /etc/nginx/sites-enabled/$NEW
  if nginx -t; then systemctl reload nginx; else
    echo "nginx -t failed — removing the new site again, nothing reloaded."; rm -f /etc/nginx/sites-enabled/$NEW "$SITE"; exit 1
  fi
else
  echo "site already present — kept."
fi

say "3/5 HTTPS certificate"
if [ ! -d /etc/letsencrypt/live/$NEW ]; then
  certbot --nginx -d "$NEW" --non-interactive --redirect --agree-tos --register-unsafely-without-email
  nginx -t && systemctl reload nginx
else
  echo "certificate already present — kept."
fi

say "4/5 App URL → https://$NEW"
cd "$APP_DIR"
sed -i "s#^PUBLIC_URL=.*#PUBLIC_URL=https://$NEW#" .env
grep -q '^PUBLIC_URL=' .env || echo "PUBLIC_URL=https://$NEW" >> .env
docker compose -f docker-compose.prod.yml up -d
for i in $(seq 1 40); do curl -fsS "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1 && break; sleep 3; done

if [ -n "$OLD" ] && [ -f /etc/nginx/sites-available/$OLD ] && [ -d /etc/letsencrypt/live/$OLD ]; then
  say "5/5 $OLD → redirect to $NEW"
  cp /etc/nginx/sites-available/$OLD /root/nginx-$OLD.bak
  cat > /etc/nginx/sites-available/$OLD <<CONF
# AskForFreelance moved to $NEW — old address only redirects (backup: /root/nginx-$OLD.bak)
server {
    listen 80;
    listen [::]:80;
    server_name $OLD;
    return 301 https://$NEW\$request_uri;
}
server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name $OLD;
    ssl_certificate /etc/letsencrypt/live/$OLD/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$OLD/privkey.pem;
    return 301 https://$NEW\$request_uri;
}
CONF
  if nginx -t; then systemctl reload nginx; else
    echo "nginx -t failed — old site restored."; cp /root/nginx-$OLD.bak /etc/nginx/sites-available/$OLD; nginx -t && systemctl reload nginx
  fi
else
  say "5/5 old domain: nothing to change"
fi

echo
curl -s -o /dev/null -w "https://$NEW → HTTP %{http_code}\n" "https://$NEW/" || true
curl -s "https://$NEW/api/health" || true
echo
echo "DOMAIN DONE ✔"
