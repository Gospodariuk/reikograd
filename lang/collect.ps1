# Збирає всі українські написи гри й показує, яких ключів бракує у словниках lang\*.json.
#   .\lang\collect.ps1            показати, скільки бракує в кожній мові
#   .\lang\collect.ps1 -Keys x    записати всі ключі у файл x, по одному в рядку
#   .\lang\collect.ps1 -Miss en   показати ключі, яких немає в en.json
param([string]$Keys, [string]$Miss)
$cs = @"
using System; using System.Collections.Generic; using System.Text; using System.Text.RegularExpressions;
public static class Pull1 {
	static List<string> list; static string t; static int p;
	public static List<string> Run(string text) { list = new List<string>(); t = text; p = 0; Code(false); return list; }
	static void Code(bool inner) {
		int depth = 0; char last = ';';
		while (p < t.Length) {
			char c = t[p];
			if (c == '/' && p + 1 < t.Length && t[p + 1] == '/') { while (p < t.Length && t[p] != '\n') p++; continue; }
			if (c == '/' && p + 1 < t.Length && t[p + 1] == '*') { p = t.IndexOf("*/", p) + 2; continue; }
			if (c == '/' && "(,=:[!&|?{};\n".IndexOf(last) >= 0) { p++; bool set = false; while (t[p] != '/' || set) { if (t[p] == '\\') p++; else if (t[p] == '[') set = true; else if (t[p] == ']') set = false; p++; } p++; last = 'x'; continue; }
			if (c == '\'' || c == '"') { var b = new StringBuilder(); p++; while (t[p] != c) { if (t[p] == '\\') p++; b.Append(t[p]); p++; } p++; list.Add(b.ToString()); last = 'x'; continue; }
			if (c == '``') { Template(); last = 'x'; continue; }
			if (c == '{') depth++; if (c == '}') { if (inner && depth == 0) { p++; return; } depth--; }
			if (!char.IsWhiteSpace(c)) last = c; p++;
		}
	}
	static void Template() {
		p++; var b = new StringBuilder(); int at = list.Count; list.Add(null);
		while (t[p] != '``') {
			if (t[p] == '\\') { p++; b.Append(t[p]); p++; continue; }
			if (t[p] == '$' && t[p + 1] == '{') { p += 2; int from = p; Code(true); b.Append(Regex.IsMatch(t.Substring(from, p - from), "^(cost|ic|chip|svg|btn|BOLT|SIGN|steps|route|flow|lack|langs)\\b") ? "<b>" : "{}"); continue; } // малюнок або жирний текст розриває напис
			b.Append(t[p]); p++;
		}
		p++; list[at] = b.ToString();
	}
	public static List<string> Split(string s) { var r = new List<string>(); foreach (Match m in Regex.Matches(s, "(?:title|aria-label|placeholder)=\"([^\"]*)\"")) r.Add(m.Groups[1].Value); foreach (var q in Regex.Split(s, "<[^<>]*>")) r.Add(q); return r; }
}
"@
if (-not ('Pull1' -as [type])) { Add-Type -TypeDefinition $cs }
$u = New-Object Text.UTF8Encoding $false; $root = Split-Path $PSScriptRoot; $uk = '[а-яіїєґА-ЯІЇЄҐ]'; $seen = New-Object 'System.Collections.Generic.HashSet[string]'; $all = New-Object Collections.ArrayList
function Add-Key($list) {
	foreach ($r in $list) {
		if ($r -notmatch $uk) { continue }
		foreach ($q in [Pull1]::Split($r)) {
			if ($q -match '="') { continue }
			$k = [regex]::Replace($q.Replace('&nbsp;', ' ').Replace([string][char]160, ' '), '\s+', ' '); $k = [regex]::Replace($k, '(\{\})+', '{}'); $k = [regex]::Replace($k, '^[\s.,:;)(]+|[\s.,:;)(]+$', '')
			if ($k -match $uk -and $seen.Add($k.ToLower())) { [void]$all.Add($k) }
		}
	}
}
$h = [IO.File]::ReadAllText("$root\index.html", $u); $h = [regex]::Replace($h, '(?s)<style>.*?</style>|<meta[^>]*>|<script type="importmap">.*?</script>', ''); $i = $h.IndexOf('<script type="module">')
Add-Key @($h.Substring(0, $i)); Add-Key ([Pull1]::Run([regex]::Replace($h.Substring($i + 22), '</(script|body|html)>', '')))
foreach ($f in 'main', 'together', 'account', 'store', 'friends', 'net', 'sim', 'rails', 'roads', 'traffic', 'trouble', 'sea', 'air', 'city', 'team', 'ages', 'grid', 'chains', 'economy', 'eras', 'feats', 'create', 'versions', 'update', 'chart', 'towns', 'undo', 'sound', 'settings', 'photo', 'lesson', 'routes', 'tree', 'study', 'detour', 'shelf', 'finance', 'gates', 'factory', 'repair') {
	$x = [IO.File]::ReadAllText("$root\js\$f.js", $u)
	if ($f -eq 'versions') { $a = $x.IndexOf('const VERSIONS = ['); $a = $x.IndexOf("`n", $x.IndexOf("`n", $a) + 1); $x = $x.Remove($a, $x.IndexOf("`n];", $a) - $a) } # зі списку версій перекладаємо лише останню
	if ($f -eq 'sim') { $x = [regex]::Replace($x, 'const TOWNS = \[.*?\];', '') }
	Add-Key ([Pull1]::Run([regex]::Replace($x, 'console\.\w+\([^;]*;', ';')))
}
if ($Keys) { [IO.File]::WriteAllLines($Keys, [string[]]$all, $u) }
"Написів: $($all.Count)"
foreach ($f in Get-ChildItem "$PSScriptRoot\*.json") {
	$have = New-Object 'System.Collections.Generic.HashSet[string]'; foreach ($p in ([IO.File]::ReadAllText($f.FullName, $u) | ConvertFrom-Json).PSObject.Properties) { [void]$have.Add($p.Name.ToLower()) }
	$no = @($all | Where-Object { -not $have.Contains($_.ToLower()) }); "$($f.BaseName): бракує $($no.Count)"; if ($Miss -eq $f.BaseName) { $no }
}