import { NightFM } from "@/components/nightfm/night-fm";
import { getLibraryTracks } from "@/lib/music-library";

export default function Home() {
  return <NightFM tracks={getLibraryTracks()} />;
}
