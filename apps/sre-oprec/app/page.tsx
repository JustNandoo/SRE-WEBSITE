import Announcer from "@/components/Announcer";
import { DEMO_MODE, ORG } from "@/lib/config";
export default function Page() { return <Announcer org={ORG} demo={DEMO_MODE} />; }
