import java.nio.charset.StandardCharsets;
import java.util.zip.ZipFile;
import java.util.regex.Pattern;

// Supplement signature and package checks. Do not print file contents on failure.
class InspectClient {
    private static final Pattern SECRET = Pattern.compile(
        "sb_secret_[a-zA-Z0-9_-]{15,}|-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----"
        + "|(?:[a-z0-9_-]+\\.)?firebase-adminsdk-[a-z0-9]+@|sk_live_[a-zA-Z0-9]{12,}");
    private static final Pattern SENSITIVE_NAME = Pattern.compile(
        "(?i)(?:^|/)(?:credentials[.]json|[.]env(?:[.][^/]*)?|[^/]+[.](?:keystore|jks|pem|p8|p12)|[^/]*firebase-adminsdk[^/]*[.]json)$");
    public static void main(String[] args) throws Exception {
        if (args.length != 3 || !args[1].matches("https://[a-z0-9]+[.]supabase[.]co")
            || !args[2].startsWith("sb_publishable_"))
            throw new IllegalArgumentException("Expected artifact, project URL and publishable key");
        String prefix = args[0].endsWith(".aab") ? "base/" : "";
        boolean embedded = false;
        try (var archive = new ZipFile(args[0])) {
            var entries = archive.entries();
            while (entries.hasMoreElements()) {
                var entry = entries.nextElement();
                String name = entry.getName();
                if (entry.isDirectory()) continue;
                if (SENSITIVE_NAME.matcher(name).find())
                    throw new SecurityException("Unexpected private file in archive");
                boolean js = name.equals(prefix + "assets/index.android.bundle");
                if (!js && !name.matches("(?i).*\\.(json|xml|txt|js|properties|dex|bundle)$")) continue;
                if (entry.getSize() < 0 || entry.getSize() > 64 * 1024 * 1024)
                    throw new SecurityException("Unexpected entry size");
                String content;
                try (var stream = archive.getInputStream(entry)) {
                    content = new String(stream.readAllBytes(), StandardCharsets.ISO_8859_1);
                }
                if (SECRET.matcher(content).find())
                    throw new SecurityException("Private credential pattern found");
                if (!js) continue;
                if (embedded || !content.contains(args[1]) || !content.contains(args[2]))
                    throw new SecurityException("Missing or ambiguous embedded backend configuration");
                if (content.contains("only-for-local-ui") || content.contains("test-only-learner"))
                    throw new SecurityException("Test identity found");
                embedded = true;
            }
        }
        if (!embedded) throw new SecurityException("Missing embedded JavaScript");
        System.out.println("Embedded backend and client credential pattern checks passed.");
    }
}
