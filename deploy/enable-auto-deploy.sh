#!/usr/bin/env bash
# One-time: add the auto-deploy cron line (safe to run again).
#   Turn off later with:  crontab -l | grep -v askforfreelance/deploy/auto-deploy.sh | crontab -
set -euo pipefail
LINE="*/5 * * * * /opt/askforfreelance/deploy/auto-deploy.sh >> /var/log/aff-autodeploy.log 2>&1"
chmod +x /opt/askforfreelance/deploy/*.sh
if crontab -l 2>/dev/null | grep -q askforfreelance/deploy/auto-deploy.sh; then
  echo "Auto-deploy already enabled."
else
  (crontab -l 2>/dev/null; echo "$LINE") | crontab -
  echo "Auto-deploy enabled: GitHub main is checked every 5 minutes. Log: /var/log/aff-autodeploy.log"
fi
