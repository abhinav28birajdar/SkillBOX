import java.io.OutputStream;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;
import java.util.HexFormat;
import java.util.jar.JarFile;
import java.util.regex.Pattern;

// Reading each entry to EOF forces the JDK to verify the signed bytes.
class VerifyBundle {
    static final Pattern SIGNATURE = Pattern.compile(
        "META-INF/(MANIFEST[.]MF|[^/]+[.](SF|RSA|DSA|EC))", Pattern.CASE_INSENSITIVE);
    public static void main(String[] args) throws Exception {
        boolean manifest = false, javascript = false;
        try (var bundle = new JarFile(args[0], true)) {
            var entries = bundle.entries();
            var seen = new java.util.HashSet<String>();
            while (entries.hasMoreElements()) {
                var entry = entries.nextElement();
                String name = entry.getName();
                if (!seen.add(name)) throw new SecurityException("Duplicate bundle entry");
                if (entry.isDirectory() || SIGNATURE.matcher(name).matches()) continue;
                try (var input = bundle.getInputStream(entry)) {
                    input.transferTo(OutputStream.nullOutputStream());
                }
                var signers = entry.getCodeSigners();
                if (signers == null || signers.length != 1)
                    throw new SecurityException("Missing or ambiguous signer");
                var cert = (X509Certificate) signers[0].getSignerCertPath().getCertificates().get(0);
                cert.checkValidity();
                var fingerprint = HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(cert.getEncoded()));
                if (!fingerprint.equalsIgnoreCase(args[1]))
                    throw new SecurityException("Unexpected upload certificate");
                manifest |= name.equals("base/manifest/AndroidManifest.xml");
                javascript |= name.equals("base/assets/index.android.bundle") && entry.getSize() > 0;
            }
        }
        if (!manifest || !javascript) throw new SecurityException("Missing manifest or embedded JS");
    }
}
