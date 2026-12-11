import {Sidebar} from '@/components/Sidebar';
import {Dock} from '@/components/Dock';
export default function CatalogLayout({children}:{children:React.ReactNode}){return <div lang="fr" className="min-h-screen bg-carbon text-text-main"><Sidebar/><Dock/><div className="min-h-screen md:pl-24 pb-24 md:pb-0">{children}</div></div>}
