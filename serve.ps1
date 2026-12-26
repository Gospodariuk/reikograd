# Локальна перевірка гри: http://127.0.0.1:8061 (лише цей ПК)
$dir = $PSScriptRoot
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8' }
$l = New-Object Net.HttpListener; $l.Prefixes.Add('http://127.0.0.1:8061/'); $l.Prefixes.Add('http://localhost:8061/'); $l.Start(); 'ready'
while ($l.IsListening) {
	$c = $l.GetContext()
	try {
		$n = $c.Request.Url.LocalPath.TrimStart('/'); if (-not $n) { $n = 'index.html' }
		$f = [IO.Path]::GetFullPath("$dir\$n"); $c.Response.Headers['Cache-Control'] = 'no-store'
		if ($f.StartsWith("$dir\") -and (Test-Path $f -PathType Leaf)) {
			$b = [IO.File]::ReadAllBytes($f); $t = $types[[IO.Path]::GetExtension($f)]
			$c.Response.ContentType = $(if ($t) { $t } else { 'application/octet-stream' })
			$c.Response.ContentLength64 = $b.Length; $c.Response.OutputStream.Write($b, 0, $b.Length)
		} else { $c.Response.StatusCode = 404 }
	} catch { "$_" }
	try { $c.Response.Close() } catch {}
}