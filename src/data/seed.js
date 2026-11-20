import avatarProfile from '../assets/avatar-profile.png'
import { avatarOptions } from './courses.js'
import { lessons } from './curriculum.js'

export const initialProfile = {
  name: 'Jennie Ruby Jane',
  email: 'rubyjane@gmail.com',
  countryCode: '+62',
  phone: '81234567890',
  avatar: avatarProfile,
}

// Completed lesson ids per course id, kept in the browser
export const initialProgress = {
  1: lessons.map((lesson) => lesson.id),
  4: ['pretest', 'video-1'],
}

export const initialReviews = [
  {
    id: 'r1',
    courseId: null,
    name: 'Gregorius Edrik Lawanto',
    batch: 'Alumni Batch 2',
    avatar: avatarOptions[4],
    rating: 3.5,
    text: 'Materinya runtut dan mudah dipahami. Studi kasusnya sangat membantu untuk langsung praktik di pekerjaan.',
  },
  {
    id: 'r2',
    courseId: null,
    name: 'Nadia Kusuma',
    batch: 'Alumni Batch 4',
    avatar: avatarOptions[2],
    rating: 4.5,
    text: 'Tutornya profesional dan responsif. Quiz di setiap modul bikin aku lebih yakin dengan pemahamanku.',
  },
]
