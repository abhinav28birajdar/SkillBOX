// Generated from the migrated PostgreSQL catalog by npm run types:db.
export type Row<T extends keyof Tables> = Tables[T]["Row"];
type Tables = {
  applications: {
    Row: {
      student: string;
      statement: string;
      status: string;
      reason: string | null;
    };
    Insert: {
      student?: string;
      statement: string;
      status?: string;
      reason?: string | null;
    };
    Update: Partial<Tables["applications"]["Insert"]>;
    Relationships: [];
  };
  attempts: {
    Row: {
      id: string;
      lesson: string;
      student: string;
      choice: number;
      passed: boolean;
      created_at: string;
    };
    Insert: {
      id?: string;
      lesson: string;
      student: string;
      choice: number;
      passed: boolean;
      created_at?: string;
    };
    Update: Partial<Tables["attempts"]["Insert"]>;
    Relationships: [];
  };
  audit_log: {
    Row: {
      id: number;
      actor: string;
      subject: string;
      action: string;
      reason: string;
      created_at: string;
    };
    Insert: {
      id?: number;
      actor: string;
      subject: string;
      action: string;
      reason: string;
      created_at?: string;
    };
    Update: Partial<Tables["audit_log"]["Insert"]>;
    Relationships: [];
  };
  certificates: {
    Row: {
      id: string;
      course: string;
      student: string;
      issued_at: string;
      revoked_at: string | null;
    };
    Insert: {
      id?: string;
      course: string;
      student: string;
      issued_at?: string;
      revoked_at?: string | null;
    };
    Update: Partial<Tables["certificates"]["Insert"]>;
    Relationships: [];
  };
  courses: {
    Row: {
      id: string;
      teacher: string;
      title: string;
      description: string;
      category: string;
      difficulty: string;
      language: string;
      outcomes: string;
      price: number;
      currency: string;
      step: number;
      status: string;
      created_at: string;
    };
    Insert: {
      id?: string;
      teacher?: string;
      title: string;
      description?: string;
      category?: string;
      difficulty?: string;
      language?: string;
      outcomes?: string;
      price?: number;
      currency?: string;
      step?: number;
      status?: string;
      created_at?: string;
    };
    Update: Partial<Tables["courses"]["Insert"]>;
    Relationships: [];
  };
  enrollments: {
    Row: { course: string; student: string; created_at: string };
    Insert: { course: string; student?: string; created_at?: string };
    Update: Partial<Tables["enrollments"]["Insert"]>;
    Relationships: [];
  };
  lessons: {
    Row: {
      id: string;
      course: string;
      module: string;
      title: string;
      position: number;
      kind: string;
      body: string;
      media: string | null;
      choices: string[] | null;
      deadline: string | null;
    };
    Insert: {
      id?: string;
      course: string;
      module: string;
      title: string;
      position: number;
      kind: string;
      body: string;
      media?: string | null;
      choices?: string[] | null;
      deadline?: string | null;
    };
    Update: Partial<Tables["lessons"]["Insert"]>;
    Relationships: [];
  };
  live_sessions: {
    Row: {
      id: string;
      course: string;
      title: string;
      scheduled_at: string;
      capacity: number;
      cancelled: boolean;
    };
    Insert: {
      id?: string;
      course: string;
      title: string;
      scheduled_at: string;
      capacity: number;
      cancelled?: boolean;
    };
    Update: Partial<Tables["live_sessions"]["Insert"]>;
    Relationships: [];
  };
  messages: {
    Row: {
      id: number;
      thread: string;
      sender: string;
      client_id: string;
      body: string;
      created_at: string;
    };
    Insert: {
      id?: number;
      thread: string;
      sender: string;
      client_id: string;
      body: string;
      created_at?: string;
    };
    Update: Partial<Tables["messages"]["Insert"]>;
    Relationships: [];
  };
  notes: {
    Row: {
      id: string;
      student: string;
      lesson: string;
      seconds: number;
      body: string;
      created_at: string;
    };
    Insert: {
      id?: string;
      student?: string;
      lesson: string;
      seconds: number;
      body: string;
      created_at?: string;
    };
    Update: Partial<Tables["notes"]["Insert"]>;
    Relationships: [];
  };
  notifications: {
    Row: {
      id: string;
      recipient: string;
      body: string;
      course: string | null;
      seen: boolean;
      created_at: string;
      thread: string | null;
    };
    Insert: {
      id?: string;
      recipient: string;
      body: string;
      course?: string | null;
      seen?: boolean;
      created_at?: string;
      thread?: string | null;
    };
    Update: Partial<Tables["notifications"]["Insert"]>;
    Relationships: [];
  };
  profiles: {
    Row: {
      id: string;
      name: string;
      username: string | null;
      bio: string;
      skills: string;
      interests: string;
      goals: string;
      level: string;
      visible: boolean;
      avatar: string | null;
      role: string;
      suspended: boolean;
    };
    Insert: {
      id: string;
      name?: string;
      username?: string | null;
      bio?: string;
      skills?: string;
      interests?: string;
      goals?: string;
      level?: string;
      visible?: boolean;
      avatar?: string | null;
      role?: string;
      suspended?: boolean;
    };
    Update: Partial<Tables["profiles"]["Insert"]>;
    Relationships: [];
  };
  progress: {
    Row: {
      student: string;
      lesson: string;
      seconds: number;
      completed: boolean;
      revision: number;
      updated_at: string;
    };
    Insert: {
      student: string;
      lesson: string;
      seconds: number;
      completed?: boolean;
      revision?: number;
      updated_at?: string;
    };
    Update: Partial<Tables["progress"]["Insert"]>;
    Relationships: [];
  };
  reservations: {
    Row: { id: string; session_id: string; student: string };
    Insert: { id?: string; session_id: string; student: string };
    Update: Partial<Tables["reservations"]["Insert"]>;
    Relationships: [];
  };
  reviews: {
    Row: { student: string; course: string; rating: number; body: string };
    Insert: { student?: string; course: string; rating: number; body: string };
    Update: Partial<Tables["reviews"]["Insert"]>;
    Relationships: [];
  };
  submissions: {
    Row: {
      lesson: string;
      student: string;
      body: string;
      score: number | null;
      feedback: string | null;
    };
    Insert: {
      lesson: string;
      student: string;
      body: string;
      score?: number | null;
      feedback?: string | null;
    };
    Update: Partial<Tables["submissions"]["Insert"]>;
    Relationships: [];
  };
  thread_participants: {
    Row: { thread: string; member: string; last_read: number };
    Insert: { thread: string; member: string; last_read?: number };
    Update: Partial<Tables["thread_participants"]["Insert"]>;
    Relationships: [];
  };
  threads: {
    Row: { id: string; course: string; student: string };
    Insert: { id?: string; course: string; student: string };
    Update: Partial<Tables["threads"]["Insert"]>;
    Relationships: [];
  };
  tickets: {
    Row: {
      id: string;
      author: string;
      category: string;
      body: string;
      status: string;
      created_at: string;
    };
    Insert: {
      id?: string;
      author?: string;
      category: string;
      body: string;
      status?: string;
      created_at?: string;
    };
    Update: Partial<Tables["tickets"]["Insert"]>;
    Relationships: [];
  };
  wishlist: {
    Row: { student: string; course: string };
    Insert: { student?: string; course: string };
    Update: Partial<Tables["wishlist"]["Insert"]>;
    Relationships: [];
  };
};
export type Database = {
  public: {
    Tables: Tables;
    Views: Record<never, never>;
    Functions: {
      add_lesson: {
        Args: {
          cid: string;
          section: string;
          heading: string;
          content: string;
          mode?: string;
          options?: string[];
          solution?: number;
          object_path?: string;
        };
        Returns: string;
      };
      answer_quiz: {
        Args: { lid: string; selection: number };
        Returns: boolean;
      };
      checkpoint: {
        Args: {
          lid: string;
          elapsed: number;
          expected: number;
          done?: boolean;
        };
        Returns: undefined;
      };
      contact_teacher: { Args: { cid: string }; Returns: string };
      enroll: { Args: { cid: string }; Returns: undefined };
      grade: {
        Args: { lid: string; sid: string; points: number; comments: string };
        Returns: undefined;
      };
      mark_read: { Args: { tid: string; mid: number }; Returns: undefined };
      moderate: {
        Args: { subject_id: string; decision: string; explanation: string };
        Returns: undefined;
      };
      person: {
        Args: { person_id: string };
        Returns: Pick<
          Row<"profiles">,
          "id" | "name" | "username" | "bio" | "skills" | "avatar"
        >[];
      };
      publish_course: { Args: { cid: string }; Returns: undefined };
      reserve: { Args: { sid: string }; Returns: string };
      send_message: {
        Args: { tid: string; nonce: string; content: string };
        Returns: number;
      };
      submit_work: {
        Args: { lid: string; response: string };
        Returns: undefined;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
