$key = (Get-Content .env.local | Select-String '^OPENROUTER_API_KEY=').Line.Split('=',2)[1].Trim()
(Invoke-RestMethod https://openrouter.ai/api/v1/key -Headers @{ Authorization = "Bearer $key" }).data |
  Select-Object usage, usage_daily, limit, limit_remaining, expires_at