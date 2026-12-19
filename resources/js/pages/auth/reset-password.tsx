import InputError from '@/components/common/input-error';
import PasswordInput from '@/components/common/password-input';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Spinner } from '@/components/ui/spinner';
import { update } from '@/routes/password';
import { Form, Head } from '@inertiajs/react';
import { Mail } from 'lucide-react';
import { Activity } from 'react';

type Props = {
    token: string;
    email: string;
    passwordRules: string;
};

export default function ResetPassword({ token, email, passwordRules }: Readonly<Props>) {
    return (
        <>
            <Head title="Reset password" />

            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="inert:pointer-events-none inert:grayscale-100"
            >
                {({ processing, errors }) => (
                    <FieldGroup>
                        <Field data-invalid={!!errors['email']}>
                            <FieldLabel htmlFor="email">Email</FieldLabel>
                            <FieldGroup>
                                <InputGroupInput
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="email"
                                    value={email}
                                    className="mt-1 block w-full"
                                    aria-invalid={!!errors['email']}
                                    readOnly
                                />
                                <InputGroupAddon align="inline-start">
                                    <Mail aria-hidden className="size-4" />
                                </InputGroupAddon>
                            </FieldGroup>
                            <InputError message={errors['email']} className="mt-2" />
                        </Field>

                        <Field data-invalid={!!errors['password']}>
                            <FieldLabel htmlFor="password">Password</FieldLabel>
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                className="mt-1 block w-full"
                                autoFocus
                                placeholder="Password"
                                passwordrules={passwordRules}
                                aria-invalid={!!errors['password']}
                            />
                            <InputError message={errors['password']} />
                        </Field>

                        <Field data-invalid={!!errors['password_confirmation']}>
                            <FieldLabel htmlFor="password_confirmation">Confirm password</FieldLabel>
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                className="mt-1 block w-full"
                                placeholder="Confirm password"
                                passwordrules={passwordRules}
                                aria-invalid={!!errors['password_confirmation']}
                            />
                            <InputError message={errors['password_confirmation']} className="mt-2" />
                        </Field>

                        <Button
                            type="submit"
                            className="mt-4 w-full"
                            isDisabled={processing}
                            data-test="reset-password-button"
                        >
                            <Activity mode={processing ? 'visible' : 'hidden'}>
                                <Spinner />
                            </Activity>
                            Reset password
                        </Button>
                    </FieldGroup>
                )}
            </Form>
        </>
    );
}

ResetPassword.layout = {
    title: 'Reset password',
    description: 'Please enter your new password below',
};
