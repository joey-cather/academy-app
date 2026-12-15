import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  RegisterFormSchema,
  type RegisterFormValues,
} from '../schemas/register.schema';
import { useRegisterMutation } from '../api/auth.mutations';
import { useRouter } from 'next/navigation';
import { useNotification } from '@/src/shared/providers/NotificationProvider';

const useRegisterForm = () => {
  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(RegisterFormSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
    mode: 'onSubmit',
  });

  const { mutateAsync } = useRegisterMutation();

  const router = useRouter();

  const { notify } = useNotification();

  const onSubmit = async (values: RegisterFormValues) => {
    try {
      const { name, email, password } = values;
      const response = await mutateAsync({ name, email, password });

      notify({
        type: 'alert',
        message: response.message || '',
        onConfirm: () => {
          router.replace('/login');
        },
      });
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

export default useRegisterForm;
