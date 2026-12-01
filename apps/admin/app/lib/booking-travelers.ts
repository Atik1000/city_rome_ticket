// Travelers are entered in one list at checkout, in cart order. Each reservation
// item owns the next N of them, where N is that item's ticket count.

export interface TravelerLike {
  name: string
  email?: string
}

export interface ItemCounts {
  num_adults: number
  num_children: number
  num_infants: number
  num_youth: number
  num_student_eu: number
}

export const ticketCount = (i: ItemCounts) =>
  i.num_adults + i.num_children + i.num_infants + i.num_youth + i.num_student_eu

/**
 * Split the flat traveler list across items. Returns, per item, the travelers
 * with their index in the flat list. Any surplus lands on the last item so no
 * name ever disappears from view.
 */
export function splitTravelers<T extends TravelerLike>(
  items: ItemCounts[],
  travelers: T[]
): { traveler: T; index: number }[][] {
  const out: { traveler: T; index: number }[][] = items.map(() => [])
  let cursor = 0
  items.forEach((item, i) => {
    const n = ticketCount(item)
    for (let k = 0; k < n && cursor < travelers.length; k++, cursor++) {
      out[i].push({ traveler: travelers[cursor], index: cursor })
    }
  })
  if (items.length > 0) {
    for (; cursor < travelers.length; cursor++) {
      out[items.length - 1].push({ traveler: travelers[cursor], index: cursor })
    }
  }
  return out
}
