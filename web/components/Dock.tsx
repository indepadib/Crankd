'use client';

import { Compass, Car, ShoppingBag, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { QuickCreateMenu } from '@/components/QuickCreateMenu';

export function Dock() {
    const pathname = usePathname();

    return (
        <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
            {/* Blur backdrop */}
            <div className="absolute inset-0 bg-carbon/80 backdrop-blur-xl border-t border-white/5" />

            <div className="relative flex items-center justify-around px-4 py-2 pb-safe">
                <DockItem href="/feed" icon={Compass} label="Fil" isActive={(pathname === '/feed' || pathname.startsWith('/feed/'))} />
                <DockItem href="/garage" icon={Car} label="Garage" isActive={(pathname === '/garage' || pathname.startsWith('/garage/'))} />

                {/* Central action opens explicit options instead of a generic form. */}
                <div className="relative -top-5">
                    <QuickCreateMenu />
                </div>

                <DockItem href="/marketplace" icon={ShoppingBag} label="Marché" isActive={(pathname === '/marketplace' || pathname.startsWith('/marketplace/'))} />
                <DockItem href="/profile" icon={User} label="Profil" isActive={(pathname === '/profile' || pathname.startsWith('/profile/') || pathname === '/settings' || pathname.startsWith('/settings/') || pathname === '/start')} />
            </div>
        </div>
    );
}

function DockItem({
    href,
    icon: Icon,
    label,
    isActive,
}: {
    href: string;
    icon: React.ElementType;
    label: string;
    isActive: boolean;
}) {
    return (
        <Link
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`relative min-w-11 flex flex-col items-center gap-1 px-2 sm:px-3 py-2 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal-orange transition-all duration-200 ${isActive ? 'text-white' : 'text-text-muted hover:text-text-dim'}`}
        >
            <Icon className={`h-6 w-6 ${isActive ? 'text-signal-orange' : ''}`} strokeWidth={isActive ? 2 : 1.8} />
            <span className={`text-[9px] font-bold uppercase tracking-wider ${isActive ? 'text-white' : 'text-text-muted'}`}>
                {label}
            </span>
            {isActive && (
                <span className="absolute bottom-1 w-1 h-1 rounded-full bg-signal-orange" />
            )}
        </Link>
    );
}
