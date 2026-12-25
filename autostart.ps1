# Open Windows XP when the TV is switched on:  .\autostart.ps1 On | Off | Status      (off unless you turn it on)
# Registers the launcher as a TV input. The TV goes back to its last input, so XP opens if it was open when the TV was switched off.
# LG blocks apps from doing this themselves, so it goes through developer mode, on the device that ares-setup-device calls "tv".
param([ValidateSet('On', 'Off', 'Status')][string]$Mode = 'Status')
$app = 'com.dorp.xplauncher'
function Send($method, $json) {
  # \042 is a double quote: keeps the command free of quotes that Windows PowerShell would drop
  $cmd = 'luna-send-pub -n 1 luna://com.webos.service.eim/' + $method + " `$(printf '" + $json.Replace('"', '\042') + "')"
  $out = (& ares-novacom -d tv --run $cmd 2>&1 | Out-String)
  if ($out -notmatch '"returnValue":\s*true') { throw "The TV refused or did not answer: $out" }
  $out
}
if ($Mode -eq 'On') { Send 'addDevice' ('{"appId":"' + $app + '","pigImage":"","mvpdIcon":""}') | Out-Null }
if ($Mode -eq 'Off') { Send 'deleteDevice' ('{"appId":"' + $app + '"}') | Out-Null }
$on = (Send 'getAllInputStatus' '{}') -match [regex]::Escape("-$app`"")
Write-Host "Open XP when the TV is switched on: $(if ($on) { 'On' } else { 'Off' })"
if ($Mode -ne 'Status' -and $on -ne ($Mode -eq 'On')) { throw 'The TV did not keep the change' }
