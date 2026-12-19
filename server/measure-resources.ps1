param(
    [Parameter(Mandatory = $true)]
    [int]$Pid,
    [int]$Seconds = 300,
    [int]$SampleSeconds = 5
)

$samples = @()
$end = (Get-Date).AddSeconds($Seconds)

while ((Get-Date) -lt $end) {
    $process = Get-Process -Id $Pid -ErrorAction SilentlyContinue
    if (-not $process) {
        Write-Error "Process $Pid is no longer running."
        break
    }

    $samples += [pscustomobject]@{
        Timestamp = (Get-Date).ToString("o")
        PID = $process.Id
        WorkingSetMB = [math]::Round($process.WorkingSet64 / 1MB, 2)
        PrivateMemoryMB = [math]::Round($process.PrivateMemorySize64 / 1MB, 2)
        CPUSeconds = [math]::Round($process.CPU, 2)
    }
    Start-Sleep -Seconds $SampleSeconds
}

if ($samples.Count -gt 0) {
    $samples | Export-Csv -NoTypeInformation -Path "$PSScriptRoot\resource-samples.csv"
    $samples | Format-Table -AutoSize
    Write-Output "Samples written to $PSScriptRoot\resource-samples.csv"
}
