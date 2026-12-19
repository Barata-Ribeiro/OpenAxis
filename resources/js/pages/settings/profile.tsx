import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import Heading from '@/components/common/heading';
import { CalendarField, InputField, SelectField } from '@/components/erp/forms/fields';
import DeleteUser from '@/components/helpers/delete-user';
import ProfileAvatar from '@/components/helpers/profile-avatar';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { edit } from '@/routes/profile';
import { send } from '@/routes/verification';
import type { Auth } from '@/types';
import { Form, Head, Link, usePage } from '@inertiajs/react';
import { getLocalTimeZone, parseDate, today } from '@internationalized/date';
import { MailSend, Phone } from 'lucide-react';
import { Activity } from 'react';

type PageProps = {
    auth: Auth;
};

const SEX_OPTIONS = [
    { id: 'male', name: 'Male' },
    { id: 'female', name: 'Female' },
];

export default function Profile({ mustVerifyEmail, status }: Readonly<{ mustVerifyEmail: boolean; status?: string }>) {
    const { auth } = usePage<PageProps>().props;

    return (
        <>
            <Head title="Profile settings" />

            <h1 className="sr-only">Profile settings</h1>

            <div className="max-w-xl space-y-6">
                <Heading variant="small" title="Profile" description="Update your avatar and personal information" />

                <Form
                    {...ProfileController.update.form()}
                    options={{ preserveScroll: true }}
                    disableWhileProcessing
                    className="space-y-6 inert:pointer-events-none inert:grayscale-100"
                >
                    {({ processing, errors }) => (
                        <>
                            <ProfileAvatar key={auth.user.avatar} avatar={auth.user.avatar} />

                            <InputField
                                name="name"
                                label="Name"
                                placeholder="Full name"
                                defaultValue={auth.user.name}
                                required
                                autoComplete="name"
                                error={errors['name']}
                            />

                            <InputField
                                type="email"
                                name="email"
                                Icon={MailSend}
                                label="Email address"
                                required
                                autoComplete="email"
                                defaultValue={auth.user.email}
                                error={errors['email']}
                            />

                            <FieldGroup className="grid gap-4 sm:grid-cols-2 sm:[&>*:nth-child(3)]:col-span-2">
                                <InputField
                                    type="tel"
                                    name="phone_number"
                                    Icon={Phone}
                                    label="Phone Number"
                                    defaultValue={auth.user.phone_number}
                                    placeholder="e.g., +1 555-555-5555"
                                    autoComplete="tel"
                                    error={errors['phone_number']}
                                />

                                <CalendarField
                                    label="Birth Date"
                                    name="birth_date"
                                    minValue={parseDate('1928-01-01')}
                                    maxValue={today(getLocalTimeZone())}
                                    defaultValue={auth.user.birth_date ?? ''}
                                    error={errors['birth_date']}
                                />

                                <InputField
                                    label="Address"
                                    name="address"
                                    defaultValue={auth.user.address ?? ''}
                                    placeholder="e.g., 123 Main St"
                                    autoComplete="street-address webauthn"
                                    error={errors['address']}
                                />
                            </FieldGroup>

                            <FieldGroup className="grid gap-4 sm:grid-cols-3">
                                <SelectField
                                    label="Sex"
                                    name="sex"
                                    defaultValue={auth.user.sex ?? undefined}
                                    options={SEX_OPTIONS}
                                    error={errors['sex']}
                                />

                                <InputField
                                    label="Gender identity"
                                    name="gender_identity"
                                    placeholder="e.g., Non-binary"
                                    defaultValue={auth.user.gender_identity ?? ''}
                                    error={errors['gender_identity']}
                                />

                                <InputField
                                    label="Pronouns"
                                    name="pronouns"
                                    placeholder="e.g., they/them"
                                    defaultValue={auth.user.pronouns ?? ''}
                                    error={errors['pronouns']}
                                />
                            </FieldGroup>

                            <Activity
                                mode={mustVerifyEmail && auth.user.email_verified_at === null ? 'visible' : 'hidden'}
                            >
                                <div>
                                    <p className="-mt-4 text-sm text-muted-foreground">
                                        Your email address is unverified.{' '}
                                        <Link
                                            href={send()}
                                            as="button"
                                            className="text-foreground underline decoration-neutral-300 underline-offset-4 transition-colors duration-300 ease-out hover:decoration-current! dark:decoration-neutral-500"
                                        >
                                            Click here to re-send the verification email.
                                        </Link>
                                    </p>

                                    <Activity mode={status === 'verification-link-sent' ? 'visible' : 'hidden'}>
                                        <div className="mt-2 text-sm font-medium text-success">
                                            A new verification link has been sent to your email address.
                                        </div>
                                    </Activity>
                                </div>
                            </Activity>

                            <div className="flex items-center gap-4">
                                <Activity mode={processing ? 'visible' : 'hidden'}>
                                    <Spinner aria-hidden />
                                </Activity>
                                <Button type="submit" isDisabled={processing} data-test="update-profile-button">
                                    Save
                                </Button>
                            </div>
                        </>
                    )}
                </Form>
            </div>

            <DeleteUser />
        </>
    );
}

Profile.layout = {
    breadcrumbs: [
        {
            title: 'Profile settings',
            href: edit(),
        },
    ],
};
