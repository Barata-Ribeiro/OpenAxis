import { destroyAvatar } from '@/actions/App/Http/Controllers/Settings/ProfileController';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { router, useFormContext } from '@inertiajs/react';
import { Link2, RotateCcw, Trash2, Upload, UserRound } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

export default function ProfileAvatar({ avatar }: Readonly<{ avatar?: string | null }>) {
    const form = useFormContext();
    const fileInput = useRef<HTMLInputElement>(null);
    const [url, setUrl] = useState('');
    const [filePreview, setFilePreview] = useState('');
    const [failed, setFailed] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const hasChanges = Boolean(url || filePreview);
    const preview = filePreview || (/^https?:\/\//i.test(url) && URL.canParse(url) ? url : avatar);
    const error = form?.errors['avatar'] ?? form?.errors['avatar_url'];

    useEffect(() => {
        return () => {
            if (filePreview) URL.revokeObjectURL(filePreview);
        };
    }, [filePreview]);

    function changeAvatar(value: string | File) {
        if (typeof value === 'string' && fileInput.current) fileInput.current.value = '';
        setUrl(typeof value === 'string' ? value : '');
        setFilePreview(typeof value === 'string' ? '' : URL.createObjectURL(value));
        setFailed(false);
        form?.clearErrors('avatar', 'avatar_url');
    }

    function deleteAvatar() {
        router.delete(destroyAvatar.url(), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => setDeleting(false),
        });
    }

    return (
        <FieldGroup className="gap-3" inert={deleting}>
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
                <div className="flex shrink-0 flex-col items-center gap-2">
                    <Avatar className="size-24 after:border-0">
                        {preview && !failed && (
                            <AvatarImage
                                key={preview}
                                src={preview}
                                alt="Avatar preview"
                                referrerPolicy="no-referrer"
                                onError={() => setFailed(true)}
                            />
                        )}
                        <AvatarFallback className="border border-dashed border-input bg-transparent">
                            <UserRound aria-hidden />
                        </AvatarFallback>
                    </Avatar>
                    {hasChanges ? (
                        <Button type="button" variant="ghost" size="sm" onPress={() => changeAvatar('')}>
                            <RotateCcw aria-hidden data-icon="inline-start" />
                            Reset
                        </Button>
                    ) : (
                        avatar && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-destructive"
                                onPress={deleteAvatar}
                            >
                                <Trash2 aria-hidden data-icon="inline-start" />
                                Delete avatar
                            </Button>
                        )
                    )}
                </div>

                <FieldGroup className="min-w-0 gap-4">
                    <Field data-invalid={Boolean(form?.errors['avatar_url'])}>
                        <FieldLabel htmlFor="avatar_url">Avatar URL</FieldLabel>
                        <InputGroup>
                            <InputGroupInput
                                id="avatar_url"
                                name="avatar_url"
                                type="url"
                                value={url}
                                onChange={(event) => changeAvatar(event.currentTarget.value)}
                                placeholder="https://example.com/avatar.jpg"
                                aria-invalid={Boolean(form?.errors['avatar_url'])}
                                aria-describedby="avatar-error"
                            />
                            <InputGroupAddon>
                                <Link2 aria-hidden />
                            </InputGroupAddon>
                        </InputGroup>
                    </Field>
                    <FieldSeparator>OR</FieldSeparator>
                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            ref={fileInput}
                            hidden
                            type="file"
                            name="avatar"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={(event) => changeAvatar(event.currentTarget.files?.[0] ?? '')}
                        />
                        <Button
                            type="button"
                            variant="outline"
                            onPress={() => fileInput.current?.click()}
                            aria-describedby="avatar-formats avatar-error"
                        >
                            <Upload aria-hidden data-icon="inline-start" />
                            Upload avatar
                        </Button>
                        <span id="avatar-formats" className="text-xs text-muted-foreground">
                            PNG, JPG or WebP up to 2 MB
                        </span>
                    </div>
                </FieldGroup>
            </div>
            <FieldError id="avatar-error">{error ?? (failed ? 'Could not load the avatar preview.' : null)}</FieldError>
        </FieldGroup>
    );
}
