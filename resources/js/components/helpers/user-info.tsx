import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useInitials } from '@/hooks/use-initials';
import { toReadableString } from '@/lib/utils';
import type { User } from '@/types';
import { Activity } from 'react';

export function UserInfo({ user, showContent = false }: Readonly<{ user: User; showContent?: boolean }>) {
    const getInitials = useInitials();

    return (
        <div className="flex items-center gap-2 px-1 py-1.5">
            <Avatar className="size-8 overflow-hidden rounded-full ring-2 ring-secondary ring-offset-2 ring-offset-background after:border-secondary/10">
                {user.avatar ? <AvatarImage src={user.avatar} alt={user.name} referrerPolicy="no-referrer" /> : null}
                <AvatarFallback className="rounded-lg bg-secondary/10 text-secondary">
                    {getInitials(user.name)}
                </AvatarFallback>
            </Avatar>

            <div className="grid flex-1 text-left text-sm leading-tight">
                <div className="inline-flex items-center gap-1.5">
                    <span className="truncate font-semibold">{user.name}</span>
                    <Activity mode={showContent ? 'visible' : 'hidden'}>
                        <Badge
                            variant="secondary"
                            className="h-4 min-w-4 gap-1 px-1 py-0.25 leading-none"
                            style={{ fontSize: '0.625rem' }}
                        >
                            {toReadableString(user.roles.at(0)?.name.replaceAll('-', ' '))}
                        </Badge>
                    </Activity>
                </div>

                <Activity mode={showContent ? 'visible' : 'hidden'}>
                    <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                </Activity>
            </div>
        </div>
    );
}
