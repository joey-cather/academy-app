import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ProfileSchema,
  type ProfileFormValues,
} from '../schemas/profile.schema';
import { useUpdateProfileMutation } from '../api/dashboard.mutations';
import { useNotification } from '@/src/shared/providers/NotificationProvider';

const useProfileForm = (userId?: number) => {
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
    mode: 'onSubmit',
  });

  const { mutateAsync } = useUpdateProfileMutation();

  const { notify } = useNotification();

  const onSubmit = async (values: ProfileFormValues) => {
    if (!userId) {
      notify({
        type: 'alert',
        message: '사용자 정보가 아직 준비되지 않았습니다.',
      });
      return;
    }

    try {
      const { name, email, password } = values;
      const response = await mutateAsync({ id: userId, name, email, password });

      notify({
        type: 'alert',
        message: response.message || '',
        onConfirm: () => {
          form.setValue('password', '');
          form.setValue('confirmPassword', '');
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

export default useProfileForm;
