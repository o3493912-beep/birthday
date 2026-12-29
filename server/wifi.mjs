import { spawnSync } from "node:child_process";
import { homedir, networkInterfaces } from "node:os";
import { join } from "node:path";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { X509Certificate } from "node:crypto";
import { createSecureContext } from "node:tls";
import { isIPv4 } from "node:net";

export const address = "192.168.10.194";
const root = join(homedir(), ".mlw-console", "wifi-" + address);
const certificate = join(root, "MyLittleWorld-WiFi.crt");
const privateFile = join(root, "server.dpapi");

function requireWifi(ok, message) {
  if (!ok) throw Object.assign(Error(message), { safe: true });
}
function windows(code, input = "") {
  requireWifi(
    process.platform === "win32",
    "Wi-Fi certificate protection requires Windows.",
  );
  const result = spawnSync(
    join(
      process.env.SystemRoot,
      "System32",
      "WindowsPowerShell",
      "v1.0",
      "powershell.exe",
    ),
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      "$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; " +
        code,
    ],
    { input, encoding: "utf8", timeout: 20000, windowsHide: true },
  );
  requireWifi(
    result.status === 0,
    "Windows could not verify the network or process the private Wi-Fi certificate.",
  );
  return result.stdout.trim();
}

// Only the public trust anchor and DPAPI-protected server identity survive.
// No signing key is exported or installed. No certificate store changes.
const generate = `
$start=[DateTimeOffset]::UtcNow.AddHours(-1)
$caKey=[Security.Cryptography.RSACng]::new(3072)
$leafKey=[Security.Cryptography.RSACng]::new(2048)
function New-WifiRequest($name,$key){
 [Security.Cryptography.X509Certificates.CertificateRequest]::new("CN=$name",$key,[Security.Cryptography.HashAlgorithmName]::SHA256,[Security.Cryptography.RSASignaturePadding]::Pkcs1)
}
$r=New-WifiRequest 'My Little World Wi-Fi Only' $caKey
$r.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($true,$true,0,$true))
$r.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509KeyUsageExtension]::new('KeyCertSign,CrlSign',$true))
$ca=$r.CreateSelfSigned($start,$start.AddDays(366))
$ip=[Console]::ReadLine()
$l=New-WifiRequest $ip $leafKey
$san=[Security.Cryptography.X509Certificates.SubjectAlternativeNameBuilder]::new()
$san.AddIpAddress([Net.IPAddress]::Parse($ip))
$l.CertificateExtensions.Add($san.Build())
$l.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509BasicConstraintsExtension]::new($false,$false,0,$true))
$l.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509KeyUsageExtension]::new('DigitalSignature,KeyEncipherment',$true))
$oids=[Security.Cryptography.OidCollection]::new()
[void]$oids.Add([Security.Cryptography.Oid]::new('1.3.6.1.5.5.7.3.1'))
$l.CertificateExtensions.Add([Security.Cryptography.X509Certificates.X509EnhancedKeyUsageExtension]::new($oids,$false))
$issued=$l.Create($ca,$start,$start.AddDays(360),[Guid]::NewGuid().ToByteArray())
$leaf=[Security.Cryptography.X509Certificates.RSACertificateExtensions]::CopyWithPrivateKey($issued,$leafKey)
$bytes=$leaf.Export([Security.Cryptography.X509Certificates.X509ContentType]::Pfx,'')
$protected=[Security.Cryptography.ProtectedData]::Protect($bytes,$null,'CurrentUser')
[Console]::WriteLine([Convert]::ToBase64String($ca.RawData))
[Console]::WriteLine([Convert]::ToBase64String($protected))
$ca.Dispose();$leaf.Dispose();$caKey.Dispose();$leafKey.Dispose()
`;
export async function wifiTls() {
  const protectedBytes = await readFile(privateFile, "utf8");
  const pfx = Buffer.from(
    windows(
      "[Console]::Write([Convert]::ToBase64String([Security.Cryptography.ProtectedData]::Unprotect([Convert]::FromBase64String([Console]::ReadLine()),$null,'CurrentUser')))",
      protectedBytes,
    ),
    "base64",
  );
  const tls = { pfx, passphrase: "", minVersion: "TLSv1.2" };
  const ctx = createSecureContext(tls);
  const leaf = new X509Certificate(ctx.context.getCertificate());
  const ca = new X509Certificate(await readFile(certificate));
  requireWifi(
    leaf.checkIP(address) &&
      leaf.verify(ca.publicKey) &&
      Date.parse(leaf.validTo) > Date.now(),
    "Check the Wi-Fi certificate and expiry.",
  );
  return tls;
}

export function sameWifi(ip) {
  return (
    isIPv4(ip) &&
    ip.startsWith("192.168.10.") &&
    !ip.endsWith(".0") &&
    !ip.endsWith(".255")
  );
}
export function checkNetwork() {
  requireWifi(
    networkInterfaces()["Wi-Fi"]?.some((a) => a.cidr === address + "/24"),
    "Expected Wi-Fi address " + address + "/24. Check ipconfig.",
  );
  const profile = windows(
    "(Get-NetConnectionProfile -InterfaceAlias 'Wi-Fi').NetworkCategory.ToString()",
  );
  requireWifi(
    profile === "Private",
    "Wi-Fi must be marked Private. Only do this on your trusted home network. See WIFI.md.",
  );
}
async function setup() {
  await mkdir(root, { recursive: true, mode: 0o700 });
  try {
    await readFile(privateFile);
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
    const [cert, encrypted] = windows(generate, address).split(/\r?\n/);
    const ca = new X509Certificate(Buffer.from(cert, "base64"));
    requireWifi(
      ca.ca && ca.verify(ca.publicKey) && encrypted,
      "Could not validate Wi-Fi CA.",
    );
    await writeFile(certificate, ca.toString(), { flag: "wx" });
    await writeFile(privateFile, encrypted, { flag: "wx", mode: 0o600 });
  }
  await wifiTls();
  console.log("Copy only this public certificate to the phone:", certificate);
  console.log(
    "SHA-256:",
    new X509Certificate(await readFile(certificate)).fingerprint256,
  );
}
if (import.meta.main)
  setup().catch((e) => {
    console.error(
      e.safe
        ? e.message
        : "Wi-Fi setup failed. Check private file access and Windows certificate support.",
      e.code || "",
    );
    process.exitCode = 1;
  });
