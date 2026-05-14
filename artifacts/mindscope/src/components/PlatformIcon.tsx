import { SiInstagram, SiReddit, SiFacebook, SiTiktok, SiX } from "react-icons/si";

export function PlatformIcon({ platform, className }: { platform: string; className?: string }) {
  switch (platform) {
    case "twitter":
      return <SiX className={className} />;
    case "instagram":
      return <SiInstagram className={className} />;
    case "reddit":
      return <SiReddit className={className} />;
    case "facebook":
      return <SiFacebook className={className} />;
    case "tiktok":
      return <SiTiktok className={className} />;
    default:
      return null;
  }
}
