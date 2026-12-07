import { UserInfo } from '@/components/helpers/user-info';
import {
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { renderInertiaLink } from '@/lib/inertia-link';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';
import type { User } from '@/types';
import { router } from '@inertiajs/react';
import { LogOut, Settings } from 'lucide-react';

type Props = {
    user: User;
};

function handleLogout() {
    router.flushAll();
    router.visit(logout());
}

export function UserMenuContent({ user }: Readonly<Props>) {
    return (
        <>
            <DropdownMenuGroup aria-label="Account">
                <DropdownMenuLabel className="mb-1 border-b border-border p-0 font-normal">
                    <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                        <UserInfo user={user} showEmail={true} />
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuItem
                    className="cursor-pointer"
                    href={edit.url()}
                    textValue="Settings"
                    render={renderInertiaLink(edit(), true)}
                >
                    <Settings className="mr-2" />
                    Settings
                </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup aria-label="Session">
                <DropdownMenuItem
                    variant="destructive"
                    className="cursor-pointer"
                    textValue="Log out"
                    onAction={handleLogout}
                    data-test="logout-button"
                >
                    <LogOut className="mr-2" />
                    Log out
                </DropdownMenuItem>
            </DropdownMenuGroup>
        </>
    );
}
