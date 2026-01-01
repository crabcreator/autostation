import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const combineDateAndTime = (baseDate: Date, targetTimeStr: string, routeStartTimeStr?: string): Date => {

  const year = baseDate.getFullYear();

  let addedDays = 0;
  
  if (routeStartTimeStr) {
     // Extract hours to compare safely
     const targetHour = parseInt(targetTimeStr.split(':')[0]);
     const startHour = parseInt(routeStartTimeStr.split(':')[0]);
     
     if (targetHour < startHour) {
        addedDays = 1;
     }
  }

  const [hours, minutes, seconds] = targetTimeStr.split(':').map(Number);
  
  const finalDate = new Date(year, baseDate.getMonth(), baseDate.getDate() + addedDays, hours, minutes, seconds || 0);

  return finalDate;
};