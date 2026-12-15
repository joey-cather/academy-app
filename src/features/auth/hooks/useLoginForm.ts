import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoginFormSchema, type LoginFormValues } from '../schemas/login.schema';
import { useLoginMutation } from '../api/auth.mutations';
import { useRouter } from 'next/navigation';
import { useNotification } from '@/src/shared/providers/NotificationProvider';

const useLoginForm = () => {
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(LoginFormSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onSubmit',
  });

  const { mutateAsync } = useLoginMutation();

  const router = useRouter();

  const { notify } = useNotification();

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await mutateAsync(values);
      router.replace('/');
    } catch (error) {
      if (error instanceof Error) {
        notify({
          type: 'alert',
          message: error.message,
        });
      }
    }
  };

  return { ...form, handleSubmit: form.handleSubmit(onSubmit) };
};

export default useLoginForm;
