import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { AREAS } from '../constants/sahulat';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      role: 'Customer',
      area: 'Gulshan-e-Iqbal',
    },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values) => {
    setError('');
    try {
      const data = await registerUser(values);
      const role = data.user.role;
      if (role === 'Admin') navigate('/admin');
      else if (role === 'Provider') navigate('/provider/onboarding');
      else navigate('/customer');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Create your Sahulat account</h1>
        <p className="mt-1 text-sm text-slate-600">
          Customers receive PKR 10,000 simulated wallet balance on signup.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Full Name</label>
              <input
                {...register('name', { required: 'Full name is required' })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                placeholder="Fatima Khan"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Phone</label>
              <input
                {...register('phone', { required: 'Phone is required' })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                placeholder="+92-300-1234567"
              />
              {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Email</label>
            <input
              type="email"
              {...register('email', { required: 'Email is required' })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              placeholder="fatima@example.pk"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Role</label>
              <select
                {...register('role')}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                <option value="Customer">Customer</option>
                <option value="Provider">Service Provider</option>
                <option value="Admin">Admin (Invite Code Required)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Area</label>
              <select
                {...register('area')}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              >
                {AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedRole === 'Admin' && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5">
              <label className="block text-xs font-semibold uppercase text-indigo-800">
                Admin Invite Code
              </label>
              <input
                {...register('inviteCode', {
                  required: 'Admin invite code is required for Admin registration',
                })}
                className="mt-1 w-full rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                placeholder="Enter invite code (e.g. SAHULAT-ADMIN-2026)"
              />
              {errors.inviteCode && (
                <p className="mt-1 text-xs text-rose-600">{errors.inviteCode.message}</p>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Password</label>
            <input
              type="password"
              {...register('password', {
                required: 'Password is required',
                minLength: { value: 6, message: 'Minimum 6 characters' },
              })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
              placeholder="Minimum 6 characters"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-teal-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
