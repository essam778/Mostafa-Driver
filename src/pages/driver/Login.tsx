import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export default function Login() {
  const nav = useNavigate()
  useEffect(() => {
    nav('/login?redirect=/admin', { replace: true })
  }, [nav])
  return null
}
