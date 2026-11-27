import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import "./CollaborationHub.css";

const EMPTY_LIST = [];

function formatTime(time) {
  return new Date(`2000-01-01T${time}`).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function Calendar({ bookings, contacts, role, onStartMessage }) {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const days = useMemo(() => {
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(firstDay);
    start.setDate(start.getDate() - firstDay.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [month]);
  const bookingsByDate = useMemo(() => bookings.reduce((grouped, booking) => {
    grouped[booking.session_date] = [...(grouped[booking.session_date] || []), booking];
    return grouped;
  }, {}), [bookings]);

  return (
    <section className="collab-panel collab-calendar" aria-label="Booked tutoring sessions calendar">
      <header className="collab-panel-heading">
        <div><p className="collab-eyebrow">UPCOMING LEARNING</p><h2>Session calendar</h2></div>
        <div className="collab-month-controls">
          <button type="button" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
          <strong>{month.toLocaleDateString([], { month: "long", year: "numeric" })}</strong>
          <button type="button" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
        </div>
      </header>
      <div className="collab-calendar-grid" role="grid" aria-label={month.toLocaleDateString([], { month: "long", year: "numeric" })}>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <span className="collab-weekday" role="columnheader" key={day}>{day}</span>)}
        {days.map((day) => {
          const dateKey = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
          const events = bookingsByDate[dateKey] || EMPTY_LIST;
          const inMonth = day.getMonth() === month.getMonth();
          return (
            <div className={`collab-day${inMonth ? "" : " is-outside"}${events.length ? " has-session" : ""}`} role="gridcell" key={dateKey}>
              <span>{day.getDate()}</span>
              {events.length > 0 && <span className="collab-day-count" aria-label={`${events.length} booked sessions`}>{events.length}</span>}
            </div>
          );
        })}
      </div>
      <div className="collab-upcoming">
        {bookings.length ? bookings.map((booking) => {
          const contactRole = role === "teacher" ? "student" : "teacher";
          const contact = contacts.find((item) => item.role === contactRole && (role !== "teacher" || item.id === booking.student_id));
          return (
            <article className="collab-session" key={booking.id}>
              <span className="collab-session-date">{formatDate(booking.session_date)}</span>
              <strong>{booking.course_name || booking.course_id} · {formatTime(booking.session_time)}</strong>
              <span>{booking.tutor_name}{booking.student_name ? ` · ${booking.student_name}` : ""}</span>
              {contact ? (
                <button type="button" className="collab-session-message" onClick={() => onStartMessage(contact.id)}>
                  Message {contactRole === "student" ? contact.display_name : "linked teacher"}
                </button>
              ) : role !== "teacher" && (
                <span className="collab-message-note">Link a teacher account to start messaging.</span>
              )}
            </article>
          );
        }) : <p className="collab-empty">No booked sessions to show yet.</p>}
      </div>
    </section>
  );
}

function Messages({ contacts, userId, selectedContactId, onSelectContact, contactsLoading, contactsError }) {
  const [messages, setMessages] = useState(EMPTY_LIST);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const activeContactId = contacts.some((contact) => contact.id === selectedContactId)
    ? selectedContactId
    : contacts[0]?.id || "";

  const loadMessages = useCallback(async () => {
    if (!activeContactId) {
      setMessages(EMPTY_LIST);
      return;
    }
    setLoading(true);
    const { data, error: loadError } = await supabase
      .from("direct_messages")
      .select("id, sender_id, recipient_id, body, created_at")
      .or(`and(sender_id.eq.${userId},recipient_id.eq.${activeContactId}),and(sender_id.eq.${activeContactId},recipient_id.eq.${userId})`)
      .order("created_at", { ascending: true })
      .limit(500);
    if (loadError) {
      console.error("Could not load messages", loadError);
      setError("Messages could not be loaded. Please try again.");
    } else {
      setMessages(data || EMPTY_LIST);
      setError("");
    }
    setLoading(false);
  }, [activeContactId, userId]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => { void loadMessages(); }, 0);
    if (!activeContactId) return () => window.clearTimeout(initialLoad);
    const timer = window.setInterval(() => { void loadMessages(); }, 15000);
    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(timer);
    };
  }, [activeContactId, loadMessages]);

  const sendMessage = async (event) => {
    event.preventDefault();
    const trimmedBody = body.trim();
    if (!trimmedBody || !activeContactId) return;
    setSending(true);
    setError("");
    const { error: sendError } = await supabase.from("direct_messages").insert({
      sender_id: userId,
      recipient_id: activeContactId,
      body: trimmedBody,
    });
    if (sendError) {
      console.error("Could not send message", sendError);
      setError("Your message could not be sent. Please try again.");
    } else {
      setBody("");
      await loadMessages();
    }
    setSending(false);
  };

  const selectedContact = contacts.find((contact) => contact.id === activeContactId);

  return (
    <section className="collab-panel collab-messages" id="collab-messages">
      <header className="collab-panel-heading">
        <div><p className="collab-eyebrow">STAY CONNECTED</p><h2>Messages</h2></div>
        {contacts.length > 0 && (
          <label className="collab-contact-picker">
            <span>Conversation with</span>
            <select value={activeContactId} onChange={(event) => onSelectContact(event.target.value)}>
              {contacts.map((contact) => (
                <option key={contact.id} value={contact.id}>{contact.display_name} · {contact.role}</option>
              ))}
            </select>
          </label>
        )}
      </header>
      {contacts.length ? (
        <>
          <div className="collab-message-list" aria-live="polite">
            {loading && messages.length === 0 ? <p className="collab-empty">Loading conversation…</p> : messages.length ? messages.map((message) => (
              <article className={`collab-message${message.sender_id === userId ? " is-mine" : ""}`} key={message.id}>
                <span>{message.sender_id === userId ? "You" : selectedContact?.display_name}</span>
                <p>{message.body}</p>
                <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</time>
              </article>
            )) : <p className="collab-empty">Start a conversation with {selectedContact?.display_name}.</p>}
          </div>
          <form className="collab-compose" onSubmit={sendMessage}>
            <label className="collab-sr-only" htmlFor="collab-message-input">Write a message</label>
            <textarea id="collab-message-input" value={body} maxLength={2000} onChange={(event) => setBody(event.target.value)} placeholder="Write a message…" required />
            <button type="submit" disabled={sending || !body.trim()}>{sending ? "Sending…" : "Send"}</button>
          </form>
        </>
      ) : <p className="collab-empty">{contactsLoading ? "Loading contacts…" : "No linked teachers or students are available to message yet."}</p>}
      {(contactsError || error) && <p className="collab-error" role="alert">{contactsError || error}</p>}
    </section>
  );
}

export default function CollaborationHub({ role, user }) {
  const [bookings, setBookings] = useState(EMPTY_LIST);
  const [contacts, setContacts] = useState(EMPTY_LIST);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [calendarError, setCalendarError] = useState("");
  const [contactsError, setContactsError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedContactId, setSelectedContactId] = useState("");

  useEffect(() => {
    const refresh = () => setRefreshKey((current) => current + 1);
    window.addEventListener("codebridge:relationships-changed", refresh);
    return () => window.removeEventListener("codebridge:relationships-changed", refresh);
  }, []);

  useEffect(() => {
    let active = true;
    const loadContacts = async () => {
      setContactsLoading(true);
      setContactsError("");
      const { data, error } = await supabase.rpc("get_message_contacts");
      if (error) throw error;
      if (active) {
        setContacts(data || EMPTY_LIST);
        setSelectedContactId((current) => (data || []).some((contact) => contact.id === current) ? current : data?.[0]?.id || "");
      }
    };
    const loadBookings = async () => {
      setBookingsLoading(true);
      setCalendarError("");
      let studentIds;
      if (role === "student") {
        studentIds = [user.id];
      } else if (role === "parent") {
        const { data, error } = await supabase.from("parent_student_links").select("student_id").eq("parent_id", user.id);
        if (error) throw error;
        studentIds = (data || []).map((link) => link.student_id);
      } else {
        const { data, error } = await supabase.from("teacher_student_links").select("student_id").eq("teacher_id", user.id);
        if (error) throw error;
        studentIds = (data || []).map((link) => link.student_id);
      }

      let bookingRows = [];
      if (studentIds.length) {
        const { data, error } = await supabase
          .from("tutoring_bookings")
          .select("id, student_id, course_id, tutor_id, session_date, session_time")
          .in("student_id", studentIds)
          .eq("status", "confirmed")
          .order("session_date", { ascending: true })
          .order("session_time", { ascending: true });
        if (error) throw error;
        bookingRows = data || [];
      }

      const [profilesResult, tutorsResult, coursesResult] = bookingRows.length ? await Promise.all([
        supabase.from("profiles").select("id, display_name").in("id", [...new Set(bookingRows.map((booking) => booking.student_id))]),
        supabase.from("tutors").select("id, display_name").in("id", [...new Set(bookingRows.map((booking) => booking.tutor_id))]),
        supabase.from("course_enrollments").select("student_id, course_id, course_name").in("student_id", [...new Set(bookingRows.map((booking) => booking.student_id))]),
      ]) : [{ data: [] }, { data: [] }, { data: [] }];
      const failed = [profilesResult, tutorsResult, coursesResult].find((result) => result.error);
      if (failed?.error) throw failed.error;

      const profileNames = new Map((profilesResult.data || []).map((item) => [item.id, item.display_name]));
      const tutorNames = new Map((tutorsResult.data || []).map((item) => [item.id, item.display_name]));
      const courseNames = new Map((coursesResult.data || []).map((item) => [`${item.student_id}:${item.course_id}`, item.course_name]));
      const calendarRows = bookingRows.map((booking) => ({
        ...booking,
        student_name: role === "student" ? "" : profileNames.get(booking.student_id) || "Student",
        tutor_name: tutorNames.get(booking.tutor_id) || "Tutor",
        course_name: courseNames.get(`${booking.student_id}:${booking.course_id}`) || booking.course_id,
      }));

      if (active) {
        setBookings(calendarRows);
      }
    };

    void loadContacts().catch((loadError) => {
      console.error("Could not load messaging contacts", loadError);
      if (active) setContactsError("Messaging contacts could not be loaded. Apply the calendar and messaging database migration, then refresh.");
    }).finally(() => {
      if (active) setContactsLoading(false);
    });
    void loadBookings().catch((loadError) => {
      console.error("Could not load booked sessions", loadError);
      if (active) setCalendarError("Booked sessions could not be loaded. Apply the latest calendar and messaging database migration, then refresh.");
    }).finally(() => {
      if (active) setBookingsLoading(false);
    });
    return () => { active = false; };
  }, [refreshKey, role, user.id]);

  const startMessage = (contactId) => {
    setSelectedContactId(contactId);
    window.setTimeout(() => {
      document.getElementById("collab-message-input")?.focus();
      document.getElementById("collab-messages")?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 0);
  };

  return (
    <section className="collab-hub">
      <div className="collab-hub-toolbar">
        {calendarError && <p className="collab-error" role="alert">{calendarError}</p>}
        <button className="collab-refresh" type="button" onClick={() => setRefreshKey((current) => current + 1)} disabled={bookingsLoading || contactsLoading}>
          {bookingsLoading || contactsLoading ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <div className="collab-layout">
        {bookingsLoading ? <p className="collab-loading">Loading booked sessions…</p> : <Calendar
          bookings={bookings}
          contacts={contacts}
          role={role}
          onStartMessage={startMessage}
        />}
        <Messages
          contacts={contacts}
          userId={user.id}
          selectedContactId={selectedContactId}
          onSelectContact={setSelectedContactId}
          contactsLoading={contactsLoading}
          contactsError={contactsError}
        />
      </div>
    </section>
  );
}
