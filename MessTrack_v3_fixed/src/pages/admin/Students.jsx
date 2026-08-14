import { useState, useEffect, useMemo } from 'react'
import { adminMarkAttendance, getStudentsList, pushSelectedStudents } from '../../api/index.js'

const HOSTELS = [ 'BH-1','BH-2','BH-3','BH-4', 'BH-5','BH-6','BH-7','BH-8', 'BH-9','BH-10','BH-11','BH-12' ]
const MEAL_TYPES = [ 'breakfast', 'lunch', 'snacks', 'dinner' ]
const MEAL_ICONS = { breakfast: '🌅', lunch: '☀️', snacks: '🍪', dinner: '🌙' }

function getCurrentMealType() {
  const now = new Date()
  const minutes = now.getHours() * 60 + now.getMinutes()

  if (minutes >= 420 && minutes <= 555)
    return 'breakfast'

  if (minutes >= 570 && minutes <= 870)
    return 'lunch'

  if (minutes >= 1020 && minutes <= 1140)
    return 'snacks'

  if (minutes >= 1230 && minutes <= 1380)
    return 'dinner'

  return null
}

function getMealStatus(mealType, taken) {

  const now = new Date()

  const currentMinutes = now.getHours() * 60 + now.getMinutes()

  const mealEndTimes = { breakfast: 555, lunch: 870, snacks: 1140, dinner: 1380 }

  if (taken) {

    return {

      symbol: '✓',

      color: '#10b981',

      title: 'Meal Taken'
    }
  }

  if (currentMinutes > mealEndTimes[mealType]) {

    return {

      symbol: '✗',

      color: '#ef4444',

      title: 'Meal Missed'
    }
  }

  return {

    symbol: '-',

    color: '#f59e0b',

    title: 'Session Running'
  }
}

function MealDot({ mealType, taken }) {
  const status = getMealStatus(mealType, taken)

  return (

    <span

      title={status.title}

      style={{

        width: 24,

        height: 24,

        borderRadius: '50%',

        display: 'inline-flex',

        alignItems: 'center',

        justifyContent: 'center',

        fontWeight: 700,

        fontSize: '0.8rem',

        background: `${status.color}20`,

        color: status.color,

        border: `1px solid ${status.color}55`
      }}
    >

      {status.symbol}

    </span>
  )
}

function CardStatus({ blocked }) {

  if (blocked) {

    return (

      <span className="card-status-blocked">

        <span className="dot dot-red" />

        Blocked

      </span>
    )
  }

  return (

    <span className="card-status-unblocked">

      <span className="dot dot-green" />

      Active

    </span>
  )
}

export default function AdminStudents() {

  const [selectedHostel, setSelectedHostel] =
    useState(HOSTELS[0])

  const [students, setStudents] =
    useState([])

  const [stats, setStats] =
    useState({

      active: 0,

      blocked: 0
    })

  const [loading, setLoading] =
    useState(false)

  const [error, setError] =
    useState('')

  const [search, setSearch] =
    useState('')

  const [statusFilter, setStatusFilter] =
    useState('All')

  const [selectedStudents, setSelectedStudents] =
    useState([])

  const [attendanceStudents, setAttendanceStudents] =
    useState([])

  const [sending, setSending] =
    useState(false)

  const [successMessage, setSuccessMessage] =
    useState('')

  const [errorMessage, setErrorMessage] =
    useState('')

  const fetchStudents = async (hostel) => {

    setLoading(true)

    setError('')

    try {

      const res =
        await getStudentsList({ hostel })

      setStudents(
        res.data.students || []
      )

      setStats(
        res.data.stats || {

          active: 0,

          blocked: 0
        }
      )

    } catch (e) {

      setError(

        e.response?.data?.message ||

        'Failed to load students'
      )

    } finally {

      setLoading(false)
    }
  }

  useEffect(() => {

    fetchStudents(selectedHostel)

  }, [selectedHostel])

  const filtered = useMemo(() => {

    let list = students

    if (statusFilter === 'Active') {

      list =
        list.filter(s => !s.blocked)
    }

    if (statusFilter === 'Blocked') {

      list =
        list.filter(s => s.blocked)
    }

    if (search.trim()) {

      const q =
        search.toLowerCase()

      list = list.filter(

        s =>

          s.name?.toLowerCase().includes(q) ||

          s.reg_no?.toLowerCase().includes(q)
      )
    }

    return list

  }, [students, statusFilter, search])

  const toggleStudent = (reg_no) => {

    setSelectedStudents(prev => {

      if (prev.includes(reg_no)) {

        return prev.filter(
          r => r !== reg_no
        )
      }

      return [...prev, reg_no]
    })
  }

  const toggleAttendance = (reg_no) => {

    setAttendanceStudents(prev => {

      if (prev.includes(reg_no)) {

        return prev.filter(
          r => r !== reg_no
        )
      }

      return [...prev, reg_no]
    })
  }

  const sendToESP32 = async () => {

  if (selectedStudents.length === 0) {

    setErrorMessage(
      'Select students first'
    )

    setSuccessMessage('')

    setTimeout(() => {

      setErrorMessage('')

    }, 3000)

    return
  }

  try {

    setSending(true)

    setErrorMessage('')

    setSuccessMessage('')

    const response =
      await pushSelectedStudents({

        hostel_block: selectedHostel,

        students: selectedStudents
      })

    const backendMessage =

      response?.data?.message ||

      'Completed'

    const results =
      response?.data?.results || []

    let added = 0

    let exists = 0

    let failed = 0

    for (const item of results) {

      if (
        item.message ===
        'Student Added'
      ) {

        added++
      }
      else if (
        item.message ===
        'Student Already Exists'
      ) {

        exists++
      }
      else {

        failed++
      }
    }

    let finalMessage = ''

if (added > 0) {

  finalMessage +=
    `✅ Student added successfully`
}

if (exists > 0) {

  if (finalMessage)
    finalMessage += ' | '

  finalMessage +=
    `⚠️ Student already exists`
}

if (failed > 0) {

  if (finalMessage)
    finalMessage += ' | '

  finalMessage +=
    `❌ Failed to add student`
}

    if (!finalMessage) {

      finalMessage =
        backendMessage
    }

    setSuccessMessage(
      finalMessage
    )

    setTimeout(() => {

      setSuccessMessage('')

    }, 3000)

    setSelectedStudents([])

  } catch (error) {

    setSuccessMessage('')

    setErrorMessage(

      error.response?.data?.message ||

      'Failed to send students'
    )

    setTimeout(() => {

      setErrorMessage('')

    }, 3000)

  } finally {

    setSending(false)
  }
}
  const markAttendance = async () => {

    if (attendanceStudents.length === 0) {

      setErrorMessage(
        'Select attendance students'
      )

      setSuccessMessage('')

      setTimeout(() => {

        setErrorMessage('')

      }, 3000)

      return
    }

    const meal_type =
      getCurrentMealType()

    if (!meal_type) {

      setErrorMessage(
        'Meal session closed'
      )

      setSuccessMessage('')

      setTimeout(() => {

        setErrorMessage('')

      }, 3000)

      return
    }

    try {

      setSending(true)

      setErrorMessage('')

      for (const reg_no of attendanceStudents) {

        try {

          await adminMarkAttendance({

            hostel_block: selectedHostel,

            reg_no,

            meal_type
          })

        } catch (error) {

          console.log(

            `Attendance skipped for ${reg_no}`,

            error.response?.data?.message
          )
        }
      }

      setAttendanceStudents([])

      await new Promise(resolve =>

        setTimeout(resolve, 500)
      )

      await fetchStudents(selectedHostel)

      setSuccessMessage(
        `${meal_type} attendance updated successfully`
      )

      setTimeout(() => {

        setSuccessMessage('')

      }, 3000)

    } catch (error) {

      setSuccessMessage('')

      setErrorMessage(

        error.response?.data?.message ||

        'Attendance failed'
      )

      setTimeout(() => {

        setErrorMessage('')

      }, 3000)

    } finally {

      setSending(false)
    }
  }

  return (

    <div>

      <div className="page-header anim-in">

        <div className="page-header-left">

          <h1>Student List</h1>

          <p className="subtitle">
            Today's meal attendance and card status
          </p>

        </div>

        <div
          style={{

            display: 'flex',

            gap: '0.75rem',

            alignItems: 'center'
          }}
        >

          <button

            className="btn btn-primary btn-sm"

            onClick={sendToESP32}

            disabled={sending}
          >

            📡 Send ({selectedStudents.length})

          </button>

          <button

            className="btn btn-success btn-sm"

            onClick={markAttendance}

            disabled={sending}
          >

            ✅ Mark Attendance ({attendanceStudents.length})

          </button>

          <button

            className="btn btn-ghost btn-sm"

            onClick={() => {

              setSuccessMessage('')

              setErrorMessage('')

              fetchStudents(selectedHostel)
            }}
          >

            ↻ Refresh

          </button>

        </div>
      </div>

      {/* SEARCH */}
      <div
        className="filter-bar anim-in anim-delay-2"
        style={{
          marginBottom: '1rem'
        }}
      >

        <div className="search-wrapper">

          <span className="search-icon">
            🔍
          </span>

          <input

            className="search-input-mini"

            placeholder="Search by name or registration number..."

            value={search}

            onChange={(e) =>
              setSearch(e.target.value)
            }

            style={{
              minWidth: '320px'
            }}
          />

        </div>

      </div>

      {/* SUCCESS MESSAGE */}
      {
        successMessage && (

          <div
            style={{
              marginBottom: '1rem',
              padding: '0.9rem 1rem',
              borderRadius: '12px',
              background: 'rgba(16,185,129,0.12)',
              border: '1px solid rgba(16,185,129,0.4)',
              color: '#10b981',
              fontWeight: 600
            }}
          >

            ✅ {successMessage}

          </div>
        )
      }

      {/* ERROR MESSAGE */}
      {
        errorMessage && (

          <div
            style={{
              marginBottom: '1rem',
              padding: '0.9rem 1rem',
              borderRadius: '12px',
              background: 'rgba(239,68,68,0.12)',
              border: '1px solid rgba(239,68,68,0.4)',
              color: '#ef4444',
              fontWeight: 600
            }}
          >

            ❌ {errorMessage}

          </div>
        )
      }

      <div

        className="anim-in anim-delay-1"

        style={{

          display: 'flex',

          flexWrap: 'wrap',

          gap: '0.4rem',

          marginBottom: '1.5rem',

          padding: '0.75rem',

          background: 'rgba(13,32,64,0.5)',

          borderRadius: 'var(--radius-md)',

          border: '1px solid var(--border)',
        }}
      >

        {HOSTELS.map(h => (

          <button

            key={h}

            onClick={() => {

              setSelectedHostel(h)

              setSearch('')

              setStatusFilter('All')
            }}

            style={{

              padding: '0.45rem 0.875rem',

              borderRadius: 'var(--radius-full)',

              border:

                selectedHostel === h

                  ? '1.5px solid var(--teal-500)'

                  : '1.5px solid var(--border)',

              background:

                selectedHostel === h

                  ? 'linear-gradient(135deg,rgba(0,201,184,0.2),rgba(0,201,184,0.08))'

                  : 'transparent',

              color:

                selectedHostel === h

                  ? 'var(--teal-400)'

                  : 'var(--text-muted)',

              fontSize: '0.8rem',

              fontWeight: 700,

              cursor: 'pointer',
            }}
          >

            {h}

          </button>
        ))}
      </div>

      <div className="table-wrapper anim-in anim-delay-3">

        <table>

          <thead>

            <tr>

              <th>📡</th>

              <th>✅</th>

              <th>#</th>

              <th>Student Name</th>

              <th>Reg No</th>

              <th>Hostel</th>

              <th>Status</th>

              {MEAL_TYPES.map(m => (

                <th
                  key={m}
                  style={{
                    textAlign: 'center'
                  }}
                >

                  {MEAL_ICONS[m]} {m}

                </th>
              ))}
            </tr>
          </thead>

          <tbody>

            {filtered.map((s, i) => (

              <tr key={s.id}>

                <td style={{ textAlign: 'center' }}>

                  <input

                    type="checkbox"

                    checked={
                      selectedStudents.includes(
                        s.reg_no
                      )
                    }

                    onChange={() =>
                      toggleStudent(s.reg_no)
                    }
                  />

                </td>

                <td style={{ textAlign: 'center' }}>

                  <input

                    type="checkbox"

                    checked={
                      attendanceStudents.includes(
                        s.reg_no
                      )
                    }

                    onChange={() =>
                      toggleAttendance(s.reg_no)
                    }
                  />

                </td>

                <td>{i + 1}</td>

                <td>{s.name}</td>

                <td>{s.reg_no}</td>

                <td>

                  <span className="badge badge-blue">

                    {s.hostel_block}

                  </span>

                </td>

                <td>

                  <CardStatus blocked={s.blocked} />

                </td>

                {MEAL_TYPES.map(m => {

                  const taken =
                    Boolean(
                      s.meals?.[m]
                    )

                  return (

                    <td
                      key={m}
                      style={{
                        textAlign: 'center'
                      }}
                    >

                      <MealDot
                        mealType={m}
                        taken={taken}
                      />

                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}