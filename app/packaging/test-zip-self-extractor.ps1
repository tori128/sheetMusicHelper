param(
    [string]$ReleaseArchive,
    [switch]$SmokePackagedApp
)

$ErrorActionPreference = "Stop"
if ($SmokePackagedApp -and -not $ReleaseArchive) {
    throw "A release archive is required to test the extracted application."
}
. (Join-Path $PSScriptRoot "zip-self-extractor.ps1")
$repositoryRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\.."))
$testParent = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd("\")
$testRoot = Join-Path $testParent (
    ".codex-zip-$([guid]::NewGuid().ToString('N').Substring(0, 8))"
)
New-Item -ItemType Directory -Path $testRoot -Force | Out-Null
$testExecutable = Join-Path $testRoot "ZipSelfExtractorTests.exe"
try {
    $compiler = Get-ZipSelfExtractorCompiler
    & $compiler /nologo /codepage:65001 /target:exe /platform:x64 /optimize+ `
        /main:ZipSelfExtractorTests "/out:$testExecutable" `
        /r:System.IO.Compression.dll /r:System.Windows.Forms.dll /r:System.Drawing.dll `
        (Join-Path $PSScriptRoot "ZipSelfExtractor.cs") `
        (Join-Path $PSScriptRoot "ZipExtractionProgressForm.cs") `
        (Join-Path $PSScriptRoot "tests\ZipSelfExtractorTests.cs")
    if ($LASTEXITCODE -ne 0) {
        throw "ZIP self-extractor test compilation failed."
    }
    if ($ReleaseArchive) {
        & $testExecutable $testRoot ([IO.Path]::GetFullPath($ReleaseArchive))
    } else {
        & $testExecutable $testRoot
    }
    if ($LASTEXITCODE -ne 0) {
        throw "ZIP self-extractor tests failed."
    }
    if ($SmokePackagedApp) {
        $applications = @(Get-ChildItem -LiteralPath (Join-Path $testRoot "release") `
            -Recurse -File -Filter "EarCopyAssist.exe")
        if ($applications.Count -ne 1) {
            throw "The extracted release must contain one EarCopyAssist.exe."
        }
        $env:EARCOPY_SMOKE_SAMPLE_RATE = "48000"
        & node (Join-Path $repositoryRoot "app\scripts\smoke-packaged.cjs") $applications[0].FullName
        if ($LASTEXITCODE -ne 0) {
            throw "The extracted release application smoke test failed."
        }
    }
} finally {
    $resolvedTestRoot = [IO.Path]::GetFullPath($testRoot)
    if (-not $resolvedTestRoot.StartsWith(
        $testParent + [IO.Path]::DirectorySeparatorChar,
        [StringComparison]::OrdinalIgnoreCase
    )) {
        throw "Test directory is outside the repository."
    }
    Remove-Item -LiteralPath $resolvedTestRoot -Recurse -Force
}
