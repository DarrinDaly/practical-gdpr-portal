import { LoginForm } from './form'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const { link } = await searchParams
  return (
    <LoginForm
      notice={link === 'expired' ? 'That link has expired or has already been used. Please ask your DPO for a new one.' : undefined}
    />
  )
}
