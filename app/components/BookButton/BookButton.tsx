'use client'

import { BookingData, bookTicketAction } from '@/app/actions'
import { Button } from '@/components/ui/button'
import React from 'react'

const BookButton = ({data}: { data:BookingData }) => {
  return (
    <Button onClick={() => bookTicketAction(data)}>
      Забронювати
    </Button>
  )
}

export default BookButton