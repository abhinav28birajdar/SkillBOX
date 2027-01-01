// Generated from the migrated PostgreSQL catalog by npm run types:db.
export type Row<T extends keyof Tables> = Tables[T]["Row"];
type Tables = {
  activity_updates: {
    Row: { id: string; owner: string | null; revision: string };
    Insert: { id?: string; owner?: string | null; revision?: string };
    Update: Partial<Tables["activity_updates"]["Insert"]>;
    Relationships: [];
  };
  announcements: {
    Row: {
      id: string;
      course: string;
      author: string;
      body: string;
      created_at: string;
    };
    Insert: {
      id?: string;
      course: string;
      author?: string;
      body: string;
      created_at?: string;
    };
    Update: Partial<Tables["announcements"]["Insert"]>;
    Relationships: [];
  };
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
      correct_count: number | null;
      expired: boolean;
    };
    Insert: {
      id?: string;
      lesson: string;
      student: string;
      choice: number;
      passed: boolean;
      created_at?: string;
      correct_count?: number | null;
      expired?: boolean;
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
  awards: {
    Row: { owner: string; lesson: string; xp: number; earned_at: string };
    Insert: { owner: string; lesson: string; xp: number; earned_at?: string };
    Update: Partial<Tables["awards"]["Insert"]>;
    Relationships: [];
  };
  bookmarks: {
    Row: { student: string; lesson: string; seconds: number };
    Insert: { student?: string; lesson: string; seconds?: number };
    Update: Partial<Tables["bookmarks"]["Insert"]>;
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
  connections: {
    Row: { follower: string; member: string; joined_at: string };
    Insert: { follower?: string; member: string; joined_at?: string };
    Update: Partial<Tables["connections"]["Insert"]>;
    Relationships: [];
  };
  content_reports: {
    Row: {
      ticket: string;
      source: string;
      target: string;
      reporter: string;
      snapshot: string;
    };
    Insert: {
      ticket: string;
      source: string;
      target: string;
      reporter: string;
      snapshot: string;
    };
    Update: Partial<Tables["content_reports"]["Insert"]>;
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
  group_members: {
    Row: { circle: string; member: string };
    Insert: { circle: string; member?: string };
    Update: Partial<Tables["group_members"]["Insert"]>;
    Relationships: [];
  };
  group_posts: {
    Row: {
      id: string;
      circle: string;
      author: string;
      body: string;
      created_at: string;
      removed: boolean;
      parent: string | null;
    };
    Insert: {
      id?: string;
      circle: string;
      author?: string;
      body: string;
      created_at?: string;
      removed?: boolean;
      parent?: string | null;
    };
    Update: Partial<Tables["group_posts"]["Insert"]>;
    Relationships: [];
  };
  invitations: {
    Row: { owner: string; code: string; redemptions: number };
    Insert: { owner?: string; code?: string; redemptions?: number };
    Update: Partial<Tables["invitations"]["Insert"]>;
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
      downloadable: boolean;
      question_count: number;
      time_limit: number;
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
      downloadable?: boolean;
      question_count?: number;
      time_limit?: number;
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
      attachment: string | null;
      report_id: string;
      removed: boolean;
    };
    Insert: {
      id?: number;
      thread: string;
      sender: string;
      client_id: string;
      body: string;
      created_at?: string;
      attachment?: string | null;
      report_id?: string;
      removed?: boolean;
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
      class_id: string | null;
      assignment: string | null;
      milestone: boolean;
      announcement: string | null;
    };
    Insert: {
      id?: string;
      recipient: string;
      body: string;
      course?: string | null;
      seen?: boolean;
      created_at?: string;
      thread?: string | null;
      class_id?: string | null;
      assignment?: string | null;
      milestone?: boolean;
      announcement?: string | null;
    };
    Update: Partial<Tables["notifications"]["Insert"]>;
    Relationships: [];
  };
  platform_settings: {
    Row: {
      singleton: boolean;
      publishing: boolean;
      push_enabled: boolean;
      maintenance: boolean;
      minimum_version: string;
    };
    Insert: {
      singleton?: boolean;
      publishing?: boolean;
      push_enabled?: boolean;
      maintenance?: boolean;
      minimum_version?: string;
    };
    Update: Partial<Tables["platform_settings"]["Insert"]>;
    Relationships: [];
  };
  posts: {
    Row: {
      id: string;
      course: string;
      author: string | null;
      client_id: string;
      parent: string | null;
      body: string;
      created_at: string;
      removed: boolean;
    };
    Insert: {
      id?: string;
      course: string;
      author?: string | null;
      client_id: string;
      parent?: string | null;
      body: string;
      created_at?: string;
      removed?: boolean;
    };
    Update: Partial<Tables["posts"]["Insert"]>;
    Relationships: [];
  };
  preferences: {
    Row: {
      owner: string;
      ranked: boolean;
      messages: boolean;
      learning: boolean;
      classes: boolean;
      push: boolean;
      timezone: string;
      quiet_start: number;
      quiet_end: number;
      recent: string[];
      daily_minutes: number;
      preferred_language: string;
    };
    Insert: {
      owner?: string;
      ranked?: boolean;
      messages?: boolean;
      learning?: boolean;
      classes?: boolean;
      push?: boolean;
      timezone?: string;
      quiet_start?: number;
      quiet_end?: number;
      recent?: string[];
      daily_minutes?: number;
      preferred_language?: string;
    };
    Update: Partial<Tables["preferences"]["Insert"]>;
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
      erasure_pending: boolean;
      paused: boolean;
      last_pause: string | null;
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
      erasure_pending?: boolean;
      paused?: boolean;
      last_pause?: string | null;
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
  quiz_drafts: {
    Row: {
      lesson: string;
      student: string;
      choice: number | null;
      flagged: boolean;
    };
    Insert: {
      lesson: string;
      student?: string;
      choice?: number | null;
      flagged?: boolean;
    };
    Update: Partial<Tables["quiz_drafts"]["Insert"]>;
    Relationships: [];
  };
  recent_courses: {
    Row: { student: string; course: string; viewed: string };
    Insert: { student?: string; course: string; viewed?: string };
    Update: Partial<Tables["recent_courses"]["Insert"]>;
    Relationships: [];
  };
  referrals: {
    Row: { owner: string; inviter: string; created_at: string };
    Insert: { owner: string; inviter: string; created_at?: string };
    Update: Partial<Tables["referrals"]["Insert"]>;
    Relationships: [];
  };
  reminders: {
    Row: {
      id: string;
      owner: string;
      title: string;
      due_at: string;
      delivered: boolean;
      booking: string | null;
    };
    Insert: {
      id?: string;
      owner?: string;
      title: string;
      due_at: string;
      delivered?: boolean;
      booking?: string | null;
    };
    Update: Partial<Tables["reminders"]["Insert"]>;
    Relationships: [];
  };
  reservations: {
    Row: {
      id: string;
      session_id: string;
      student: string;
      attended: boolean | null;
    };
    Insert: {
      id?: string;
      session_id: string;
      student: string;
      attended?: boolean | null;
    };
    Update: Partial<Tables["reservations"]["Insert"]>;
    Relationships: [];
  };
  reviews: {
    Row: { student: string; course: string; rating: number; body: string };
    Insert: { student?: string; course: string; rating: number; body: string };
    Update: Partial<Tables["reviews"]["Insert"]>;
    Relationships: [];
  };
  study_groups: {
    Row: { id: string; course: string; founder: string; title: string };
    Insert: { id?: string; course: string; founder?: string; title: string };
    Update: Partial<Tables["study_groups"]["Insert"]>;
    Relationships: [];
  };
  study_items: {
    Row: {
      id: string;
      owner_id: string;
      kind: string;
      title: string;
      body: string;
      created_at: string;
    };
    Insert: {
      id?: string;
      owner_id?: string;
      kind: string;
      title: string;
      body: string;
      created_at?: string;
    };
    Update: Partial<Tables["study_items"]["Insert"]>;
    Relationships: [];
  };
  submissions: {
    Row: {
      lesson: string;
      student: string;
      body: string;
      score: number | null;
      feedback: string | null;
      attachment: string | null;
    };
    Insert: {
      lesson: string;
      student: string;
      body: string;
      score?: number | null;
      feedback?: string | null;
      attachment?: string | null;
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
  thread_settings: {
    Row: { owner: string; thread: string; muted: boolean; blocked: boolean };
    Insert: {
      owner?: string;
      thread: string;
      muted?: boolean;
      blocked?: boolean;
    };
    Update: Partial<Tables["thread_settings"]["Insert"]>;
    Relationships: [];
  };
  threads: {
    Row: { id: string; course: string; student: string | null };
    Insert: { id?: string; course: string; student?: string | null };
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
  venues: {
    Row: {
      owner: string;
      name: string;
      locality: string;
      lat_e4: number;
      lon_e4: number;
      listed: boolean;
    };
    Insert: {
      owner?: string;
      name: string;
      locality: string;
      lat_e4: number;
      lon_e4: number;
      listed?: boolean;
    };
    Update: Partial<Tables["venues"]["Insert"]>;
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
      allow_download: {
        Args: { lid: string; enabled: boolean };
        Returns: undefined;
      };
      answer_quiz: {
        Args: { lid: string; selection: number };
        Returns: boolean;
      };
      append_note: {
        Args: { lid: string; nonce: string; elapsed: number; content: string };
        Returns: string;
      };
      archive_course: {
        Args: { cid: string; archived: boolean; reason: string };
        Returns: undefined;
      };
      assessment: {
        Args: {
          lid: string;
          operation: string;
          run_id: string;
          expected: number;
          question: number;
          selection: number;
          flagged: boolean;
        };
        Returns: string;
      };
      browse_courses: {
        Args: { term: string; page_number: number };
        Returns: string;
      };
      can_resume: { Args: {}; Returns: boolean };
      checkpoint: {
        Args: {
          lid: string;
          elapsed: number;
          expected: number;
          done?: boolean;
        };
        Returns: undefined;
      };
      collect_reminders: { Args: {}; Returns: undefined };
      contact_teacher: { Args: { cid: string }; Returns: string };
      create_assessment: {
        Args: {
          cid: string;
          section: string;
          heading: string;
          instructions: string;
          minutes: number;
          items: string;
          nonce: string;
        };
        Returns: string;
      };
      delivery_result: {
        Args: { job: string; claim: string; outcome: string; receipt: string };
        Returns: undefined;
      };
      enroll: { Args: { cid: string }; Returns: undefined };
      grade: {
        Args: { lid: string; sid: string; points: number; comments: string };
        Returns: undefined;
      };
      group_directory: { Args: { gid: string }; Returns: string };
      handle_ticket: {
        Args: { ticket: string; resolution: string; explanation: string };
        Returns: undefined;
      };
      mark_read: { Args: { tid: string; mid: number }; Returns: undefined };
      moderate: {
        Args: { subject_id: string; decision: string; explanation: string };
        Returns: undefined;
      };
      my_sessions: { Args: {}; Returns: string };
      next_delivery: { Args: {}; Returns: string };
      pause_account: { Args: {}; Returns: undefined };
      person: {
        Args: { person_id: string };
        Returns: Pick<
          Row<"profiles">,
          "id" | "name" | "username" | "bio" | "skills" | "avatar"
        >[];
      };
      post_message: {
        Args: {
          cid: string;
          nonce: string;
          content: string;
          reply_to?: string;
        };
        Returns: string;
      };
      prepare_erasure: { Args: { subject_id: string }; Returns: string };
      publish_course: { Args: { cid: string }; Returns: undefined };
      redeem_invite: { Args: { invite: string }; Returns: undefined };
      register_device: {
        Args: { device: string; push_token: string };
        Returns: undefined;
      };
      report_content: {
        Args: { area: string; item: string; reason: string };
        Returns: string;
      };
      reserve: { Args: { sid: string }; Returns: string };
      resume_account: { Args: {}; Returns: undefined };
      review_content: {
        Args: { report: string; explanation: string };
        Returns: undefined;
      };
      send_file: {
        Args: {
          tid: string;
          nonce: string;
          content: string;
          object_path: string;
        };
        Returns: number;
      };
      send_message: {
        Args: { tid: string; nonce: string; content: string };
        Returns: number;
      };
      service_status: { Args: {}; Returns: string };
      set_publishing: { Args: { enabled: boolean }; Returns: undefined };
      standings: { Args: {}; Returns: { handle: string; points: number }[] };
      submit_file: {
        Args: { lid: string; response: string; object_path: string };
        Returns: undefined;
      };
      submit_work: {
        Args: { lid: string; response: string };
        Returns: undefined;
      };
      syllabus: { Args: { cid: string }; Returns: string };
      thread_summary: {
        Args: {};
        Returns: { tid: string; unread: number; latest: string | null }[];
      };
      verify_certificate: { Args: { credential: string }; Returns: string };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
