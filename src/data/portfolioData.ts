export type ProjectCategory = 'All' | 'Python & Data' | 'Vision & Voice' | 'Web & Campus';

export interface ProjectItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  technologies: string[];
  category: Exclude<ProjectCategory, 'All'>;
  featured?: boolean;
  imageUrl?: string;
  imageAlt?: string;
  interactiveReticle?: boolean;
  /**
   * Configurable repository URL. Leave empty ('') until the public repository link is ready.
   */
  githubUrl: string;
  /**
   * Configurable live demo URL. Leave empty ('') if no live deployment is available.
   */
  liveDemoUrl: string;
}

export interface SkillCategory {
  id: string;
  title: string;
  summary: string;
  items: string[];
}

export interface JourneyStep {
  step: string;
  title: string;
  description: string;
  focus: string;
}

export interface GoalItem {
  title: string;
  description: string;
}

export const HERO_VISUAL_URL = '/src/assets/images/hero_neural_matrix_1797082840766.jpg';

export const PERSONAL_INFO = {
  name: 'Shubham Kamble',
  headline: 'Aspiring AI/ML Developer & Cybersecurity Enthusiast',
  intro:
    'First-year B.Tech Computer Science and Engineering (AI & ML) student building foundational projects in Python, C++, computer vision, automation, and modern web development.',
  location: 'Pune, Maharashtra',
  education: {
    degree: 'B.Tech — Computer Science and Engineering (AI & ML)',
    year: 'First Year',
    college: 'MIT Academy of Engineering, Pune, Maharashtra',
    summary:
      'Building core engineering fundamentals in programming, data structures, mathematics, and applied problem-solving while independently exploring machine learning and cybersecurity.',
  },
  aboutParagraphs: [
    'I am a first-year B.Tech student pursuing Computer Science and Engineering with a specialization in Artificial Intelligence and Machine Learning at MIT Academy of Engineering, Pune.',
    'My programming journey started with Python and quickly expanded into structured data handling with JSON, desktop automation, C++, and hands-on experimentation with OpenCV and web interfaces. I enjoy turning concepts into tangible software—whether that is a command-line utility, a computer vision script, or a multi-module student hub.',
    'Alongside AI and ML, I have a strong interest in cybersecurity, ethical hacking fundamentals, and cloud security. My focus right now is steady: deepen my core computer science fundamentals, build practical projects, collaborate with peers, and prepare for future engineering internships.',
  ],
  interests: [
    'Artificial Intelligence and Machine Learning',
    'Cybersecurity',
    'Python Development',
    'C++ Programming',
    'Ethical Hacking',
    'Cloud Security',
    'Automation',
    'Modern Web Development',
  ],
  careerGoal:
    'Build practical technical skills, work on meaningful projects, gain internship experience, collaborate with developers, and continuously improve as a software and technology professional.',
};

export const CONTACT_INFO = {
  email: 'shubhamkamble1234@gmail.com',
  githubUrl: 'https://github.com/shubhambhagwankamble1234-ctrl',
  githubHandle: 'github.com/shubhambhagwankamble1234-ctrl',
  linkedinUrl: 'https://www.linkedin.com/in/shubham-kamble-430506439',
  linkedinHandle: 'linkedin.com/in/shubham-kamble-430506439',
};

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'programming',
    title: 'Programming',
    summary: 'Core languages used across scripts, coursework, and desktop tools.',
    items: ['Python', 'C++'],
  },
  {
    id: 'tools',
    title: 'Development Tools',
    summary: 'Daily workspace, version control, and collaborative code hosting.',
    items: ['Visual Studio Code', 'Git', 'GitHub'],
  },
  {
    id: 'data',
    title: 'Data & Libraries',
    summary: 'Structured data storage, numerical computation, and vision tooling.',
    items: ['JSON', 'NumPy', 'Pandas', 'OpenCV'],
  },
  {
    id: 'interests',
    title: 'Areas of Interest',
    summary: 'Domains guiding my independent study and project direction.',
    items: ['AI & Machine Learning', 'Cybersecurity', 'Cloud Security', 'Automation'],
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'campusmate',
    title: 'CampusMate',
    subtitle: 'Smart Student Hub',
    description:
      'A student productivity and campus management platform bringing together a personal dashboard, class timetable, assignment tracker, campus events, Lost & Found board, and study planning.',
    highlights: [
      'Unified student dashboard for daily academic organization',
      'Weekly timetable schedule and assignment deadline tracking',
      'Campus events feed, Lost & Found listings, and study planning tools',
    ],
    technologies: ['HTML', 'CSS', 'JavaScript', 'UI Architecture'],
    category: 'Web & Campus',
    featured: true,
    imageUrl: '/src/assets/images/project_campusmate_ui_1797082842361.jpg',
    imageAlt: 'CampusMate Smart Student Hub dashboard interface presentation',
    githubUrl: '',
    liveDemoUrl: '',
  },
  {
    id: 'opencv-object-detection',
    title: 'OpenCV Object Detection',
    subtitle: 'Computer Vision Experimentation',
    description:
      'A practical computer vision project using OpenCV to explore image preprocessing, frame analysis, and real-time object detection workflows.',
    highlights: [
      'Real-time camera and image stream frame processing with OpenCV',
      'Bounding box rendering and label overlay experimentation',
      'Foundation for deeper study in visual perception and ML pipelines',
    ],
    technologies: ['Python', 'OpenCV', 'NumPy'],
    category: 'Vision & Voice',
    imageUrl: '/src/assets/images/project_opencv_vision_1797082842349.jpg',
    imageAlt: 'Overhead desk setup with orange computer vision bounding boxes',
    githubUrl: '',
    liveDemoUrl: '',
  },
  {
    id: 'alex-voice-controller',
    title: 'Alex Voice Controller',
    subtitle: 'Voice-Controlled Desktop Automation',
    description:
      'A desktop automation assistant built to experiment with spoken command recognition and hands-free system task execution.',
    highlights: [
      'Voice command parsing for common desktop actions and shortcuts',
      'Modular Python command handlers for extensible automation',
      'Hands-on exploration of human-computer voice interaction',
    ],
    technologies: ['Python', 'Voice Interaction', 'Desktop Automation'],
    category: 'Vision & Voice',
    imageUrl: '/src/assets/images/project_alex_voice_1797082843120.jpg',
    imageAlt: 'Acoustic waveform hardware sculpture representing voice automation',
    githubUrl: '',
    liveDemoUrl: '',
  },
  {
    id: 'custom-cursor',
    title: 'Custom Cursor',
    subtitle: 'Triangular Reticle Interaction',
    description:
      'A custom triangular reticle cursor built from scratch using HTML, CSS, and JavaScript featuring smooth interpolated tracking and interactive hover states.',
    highlights: [
      'Precision geometric triangular reticle rendered with clean DOM/SVG styling',
      'Smooth lerp-based cursor motion and interactive target feedback',
      'Zero external animation libraries required',
    ],
    technologies: ['HTML', 'CSS', 'JavaScript'],
    category: 'Web & Campus',
    interactiveReticle: true,
    githubUrl: '',
    liveDemoUrl: '',
  },
  {
    id: 'json-expense-tracker',
    title: 'JSON Expense Tracker',
    subtitle: 'Structured Personal Ledger',
    description:
      'An expense tracking tool built with Python and JSON persistence, demonstrating core programming fundamentals, input validation, and structured data handling.',
    highlights: [
      'Create, categorize, and inspect expense entries stored in JSON',
      'Clean separation between data persistence and CLI interaction',
      'Reliable read/write serialization and summary calculations',
    ],
    technologies: ['Python', 'JSON', 'Data Handling'],
    category: 'Python & Data',
    imageUrl: '/src/assets/images/project_expense_tracker_1797082842418.jpg',
    imageAlt: 'Minimalist dark slate financial ledger and data grid composition',
    githubUrl: '',
    liveDemoUrl: '',
  },
  {
    id: 'python-calculator',
    title: 'Python Calculator',
    subtitle: 'CLI & Tkinter GUI Versions',
    description:
      'A dual-interface calculator built in Python offering both a fast command-line mode and a clean desktop graphical interface powered by Tkinter.',
    highlights: [
      'Consistent arithmetic evaluation logic shared across CLI and GUI modes',
      'Event-driven Tkinter button layout with clear display feedback',
      'Input error handling for division by zero and invalid expressions',
    ],
    technologies: ['Python', 'Tkinter', 'CLI'],
    category: 'Python & Data',
    imageUrl: '/src/assets/images/project_python_calc_1797082844319.jpg',
    imageAlt: 'Matte black mechanical calculator with orange enter key',
    githubUrl: '',
    liveDemoUrl: '',
  },
];

export const LEARNING_JOURNEY: JourneyStep[] = [
  {
    step: '01',
    title: 'Learning Python',
    description:
      'Started with Python syntax, loops, conditionals, functions, and structured problem-solving exercises.',
    focus: 'Programming Foundations',
  },
  {
    step: '02',
    title: 'Learning JSON and Object-Oriented Programming',
    description:
      'Practiced representing real-world entities with classes and objects while persisting structured state in JSON files.',
    focus: 'Data & OOP Design',
  },
  {
    step: '03',
    title: 'Exploring C++',
    description:
      'Expanded into statically typed programming, pointers, and algorithmic problem-solving alongside university coursework.',
    focus: 'Core Computer Science',
  },
  {
    step: '04',
    title: 'Building Beginner Programming Projects',
    description:
      'Built practical utilities including CLI and Tkinter calculators and a JSON-backed expense tracker to solidify fundamentals.',
    focus: 'Applied Practice',
  },
  {
    step: '05',
    title: 'Exploring Computer Vision',
    description:
      'Experimented with OpenCV and NumPy to understand image frames, filtering, and real-time object detection basics.',
    focus: 'AI & Computer Vision',
  },
  {
    step: '06',
    title: 'Learning Cybersecurity Concepts',
    description:
      'Studying ethical hacking fundamentals, network awareness, secure coding habits, and cloud security principles.',
    focus: 'Security Mindset',
  },
  {
    step: '07',
    title: 'Developing Larger Projects',
    description:
      'Designing multi-feature applications like CampusMate, voice-driven desktop automation, and interactive web interfaces.',
    focus: 'System Thinking',
  },
];

export const GOALS_AND_INTERESTS: GoalItem[] = [
  {
    title: 'AI & ML Development',
    description:
      'Build a strong mathematical and algorithmic foundation to create practical machine learning and computer vision tools.',
  },
  {
    title: 'Cybersecurity & Cloud Security',
    description:
      'Understand how systems fail, practice ethical security analysis, and learn how modern cloud environments are hardened.',
  },
  {
    title: 'Practical Software Development',
    description:
      'Write readable, maintainable code in Python, C++, and TypeScript/JavaScript that solves everyday student and developer problems.',
  },
  {
    title: 'Open-Source Contributions',
    description:
      'Learn collaborative Git workflows, issue triage, and documentation standards by contributing to community repositories.',
  },
  {
    title: 'Internship Opportunities',
    description:
      'Gain real-world engineering exposure through technical internships where I can learn from experienced mentors and contribute reliably.',
  },
  {
    title: 'Collaborative Technical Projects',
    description:
      'Partner with fellow students and builders on hackathons, campus tools, and security or AI study groups.',
  },
];
