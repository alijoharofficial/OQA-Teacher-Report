import { redirect } from 'next/navigation';

/** The portal home is out of scope here; send visitors to the demo report. */
export default function Home() {
  redirect('/teacher/session/demo/report');
}
