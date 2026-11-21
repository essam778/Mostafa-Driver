import FleetSection from './FleetSection'
import TouristsSection from './TouristsSection'

export { FleetSection, TouristsSection }

interface FleetAndExperienceProps {
  phone?: string | null
}

export default function FleetAndExperience({ phone = '201010846281' }: FleetAndExperienceProps) {
  return (
    <>
      <FleetSection phone={phone} />
      <TouristsSection phone={phone} />
    </>
  )
}
