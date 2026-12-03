import Heading from '@/components/common/heading';
import { LinkButton } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { renderInertiaLink } from '@/lib/inertia-link';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { index as loginAttempts } from '@/routes/login-attempts';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import { index as sessions } from '@/routes/sessions';
import type { NavItem } from '@/types';
import type { PropsWithChildren } from 'react';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profile',
        href: edit(),
        icon: null,
    },
    {
        title: 'Security',
        href: editSecurity(),
        icon: null,
    },
    {
        title: 'Appearance',
        href: editAppearance(),
        icon: null,
    },
    {
        title: 'Sessions',
        href: sessions(),
        icon: null,
    },
    {
        title: 'Login Attempts',
        href: loginAttempts(),
        icon: null,
    },
];

export default function SettingsLayout({ children }: Readonly<PropsWithChildren>) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <div className="px-4 py-6">
            <Heading title="Settings" description="Manage your profile and account settings" />

            <div className="flex flex-col lg:flex-row lg:space-x-12">
                <aside className="w-full max-w-xl lg:w-48">
                    <nav className="flex flex-col space-y-1 space-x-0" aria-label="Settings">
                        {sidebarNavItems.map((item, index) => (
                            <LinkButton
                                key={`${toUrl(item.href)}-${index}`}
                                size="sm"
                                variant="ghost"
                                href={toUrl(item.href)}
                                render={renderInertiaLink(item.href)}
                                className={cn('w-full justify-start', {
                                    'bg-muted': isCurrentOrParentUrl(item.href),
                                })}
                            >
                                {item.icon && <item.icon />}
                                {item.title}
                            </LinkButton>
                        ))}
                    </nav>
                </aside>

                <Separator className="my-6 lg:hidden" />

                <div className="flex-1 md:max-w-2xl">
                    <section className="max-w-xl space-y-12">{children}</section>
                </div>
            </div>
        </div>
    );
}
