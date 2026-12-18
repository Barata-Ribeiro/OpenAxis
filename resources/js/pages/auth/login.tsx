import InputError from '@/components/common/input-error';
import PasswordInput from '@/components/common/password-input';
import TextLink from '@/components/common/text-link';
import PasskeyVerify from '@/components/helpers/passkey/passkey-verify';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
import { Form, Head } from '@inertiajs/react';
import { Mail } from 'lucide-react';
import { Activity } from 'react';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

export default function Login({ status, canResetPassword }: Readonly<Props>) {
    return (
        <>
            <Head title="Log in" />

            <PasskeyVerify />

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                disableWhileProcessing
                className="flex flex-col gap-6 inert:pointer-events-none inert:grayscale-100"
            >
                {({ processing, errors }) => (
                    <>
                        <FieldGroup>
                            <Field data-invalid={errors['email']}>
                                <FieldLabel htmlFor="email">Email address</FieldLabel>
                                <InputGroup>
                                    <InputGroupInput
                                        id="email"
                                        type="email"
                                        name="email"
                                        required
                                        autoFocus
                                        autoComplete="email"
                                        aria-invalid={!!errors['email']}
                                        placeholder="email@example.com"
                                    />
                                    <InputGroupAddon align="inline-start">
                                        <Mail aria-hidden className="size-4" />
                                    </InputGroupAddon>
                                </InputGroup>
                                <InputError message={errors['email']} />
                            </Field>

                            <Field data-invalid={errors['password']}>
                                <div className="flex items-center">
                                    <FieldLabel htmlFor="password">Password</FieldLabel>
                                    <Activity mode={canResetPassword ? 'visible' : 'hidden'}>
                                        <TextLink href={request()} className="ml-auto text-sm">
                                            Forgot your password?
                                        </TextLink>
                                    </Activity>
                                </div>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    required
                                    autoComplete="current-password"
                                    placeholder="Password"
                                    aria-invalid={!!errors['password']}
                                />
                                <InputError message={errors['password']} />
                            </Field>

                            <Label htmlFor="remember">
                                <Checkbox id="remember" name="remember" />
                                Remember me
                            </Label>

                            <Button
                                type="submit"
                                className="mt-4 w-full"
                                isDisabled={processing}
                                data-test="login-button"
                            >
                                <Activity mode={processing ? 'visible' : 'hidden'}>
                                    <Spinner />
                                </Activity>
                                Log in
                            </Button>
                        </FieldGroup>

                        <div className="text-center text-sm text-muted-foreground">
                            Don't have an account? <TextLink href={register()}>Sign up</TextLink>
                        </div>
                    </>
                )}
            </Form>

            {status && <div className="mb-4 text-center text-sm font-medium text-success">{status}</div>}
        </>
    );
}

Login.layout = {
    title: 'Log in to your account',
    description: 'Enter your email and password below to log in',
};
