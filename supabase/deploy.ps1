param(
  [string]$ProjectRef = "pvklocgvhrdvlcssgxny"
)

$accessToken = $env:SUPABASE_ACCESS_TOKEN
if (-not $accessToken) {
  throw "SUPABASE_ACCESS_TOKEN is not set. Create a Supabase access token and set it only in your private terminal session."
}

npx --yes supabase login --token $accessToken --name crushzone-deploy
if ($LASTEXITCODE -ne 0) {
  throw "Supabase CLI login failed."
}

npx --yes supabase link --project-ref $ProjectRef
if ($LASTEXITCODE -ne 0) {
  throw "Could not link Supabase project $ProjectRef."
}

npx --yes supabase db push
if ($LASTEXITCODE -ne 0) {
  throw "Supabase migration deployment failed."
}

Write-Host "CrushZone migration deployed successfully. Refresh the app."
