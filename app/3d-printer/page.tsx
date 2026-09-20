import { headers } from 'next/headers';
import { env } from 'cloudflare:workers';
import PrinterDashboard from './PrinterDashboard';
import './printer.css';
export const dynamic='force-dynamic';
export const metadata={title:'3D printer · Pelmeniicc Wiki',robots:{index:false,follow:false}};
export default async function PrinterPage(){
  const h=await headers(),email=h.get('oai-authenticated-user-email')?.toLowerCase();
  const owner=(env as unknown as {PRINTER_OWNER_EMAIL?:string}).PRINTER_OWNER_EMAIL?.trim().toLowerCase();
  return <PrinterDashboard authorized={!!email&&!!owner&&email===owner} signedIn={!!email}/>;
}
