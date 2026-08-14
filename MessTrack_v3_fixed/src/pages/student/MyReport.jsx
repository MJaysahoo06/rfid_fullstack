import { useState, useEffect } from 'react'
import { studentSelfReport } from '../../api/index.js'
import { useAuth } from '../../context/AuthContext.jsx'

const MEAL_ICONS = { breakfast:'🌅', lunch:'☀️', snacks:'🍪', dinner:'🌙' }

const MONTHS = [ 'January','February','March','April', 'May','June','July','August', 'September','October','November','December' ]

export default function StudentMyReport() {

  const { user } = useAuth()

  const now = new Date()

  const [month, setMonth] =
    useState(now.getMonth() + 1)

  const [year, setYear] =
    useState(now.getFullYear())

  const [report, setReport] =
    useState(null)

  const [loading, setLoading] =
    useState(false)

  const [error, setError] =
    useState('')

  const fetchReport = async () => {

    setLoading(true)

    setError('')

    setReport(null)

    try {

      const res =
        await studentSelfReport({
          month,
          year
        })

      setReport(res.data)

    } catch (e) {

      setError(
        e.response?.data?.message ||
        'Failed to load report'
      )

    } finally {

      setLoading(false)
    }
  }

  useEffect(() => {

    fetchReport()

  }, [month, year])

  const totalMeals =
    report?.consumed_meals?.reduce(
      (acc, m) =>
        acc + Number(m.count || 0),
      0
    ) || 0

  return (

    <div>

      <div className="page-header anim-in">

        <div className="page-header-left">

          <h1>My Report</h1>

          <p className="subtitle">
            Your meal consumption and billing summary
          </p>

        </div>

        <div style={{
          display:'flex',
          gap:'0.5rem',
          alignItems:'center'
        }}>

          <select
            className="filter-select-mini"
            value={month}
            onChange={e =>
              setMonth(+e.target.value)
            }
          >

            {MONTHS.map((m,i) => (

              <option
                key={i}
                value={i+1}
              >
                {m}
              </option>
            ))}
          </select>

          <select
            className="filter-select-mini"
            value={year}
            onChange={e =>
              setYear(+e.target.value)
            }
          >

            {[2023,2024,2025,2026]
              .map(y => (

              <option
                key={y}
                value={y}
              >
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (

        <div className="alert alert-error anim-in">
          ⚠️ {error}
        </div>
      )}

      {loading ? (

        <div className="loader-page">

          <div className="spinner" />

          <p className="loader-text">
            Loading report…
          </p>

        </div>

      ) : report ? (

        <>

          {/* TOP STATS */}

          <div
            className="stats-grid anim-in"
            style={{
              gridTemplateColumns:
                'repeat(3,1fr)',
              marginBottom:'1.25rem'
            }}
          >

            <div className="stat-card">

              <div className="stat-card-icon icon-blue">
                🍽️
              </div>

              <div className="stat-body">

                <div className="stat-label">
                  Total Meals
                </div>

                <div className="stat-value">
                  {totalMeals}
                </div>

              </div>
            </div>

            <div className="stat-card">

              <div className="stat-card-icon icon-emerald">
                💰
              </div>

              <div className="stat-body">

                <div className="stat-label">
                  Total Amount
                </div>

                <div className="stat-value">
                  ₹{report.total_amount || 0}
                </div>

              </div>
            </div>

            <div className="stat-card">

              <div className="stat-card-icon icon-rose">
                🚫
              </div>

              <div className="stat-body">

                <div className="stat-label">
                  Blocked Meals
                </div>

                <div className="stat-value">
                  {report.blocked_meals?.length || 0}
                </div>

              </div>
            </div>
          </div>

          <div
            className="anim-in"
            style={{
              display:'grid',
              gridTemplateColumns:'1fr 340px',
              gap:'1.25rem'
            }}
          >

            {/* BILL TABLE */}

            <div className="table-wrapper">

              <table>

                <thead>

                  <tr>

                    <th>Meal</th>

                    <th>Count</th>

                    <th>Price</th>

                    <th>Subtotal</th>

                  </tr>
                </thead>

                <tbody>

                  {report.consumed_meals?.length ? (

                    report.consumed_meals.map(meal => (

                      <tr key={meal.meal_type}>

                        <td>

                          <div style={{
                            display:'flex',
                            alignItems:'center',
                            gap:'0.6rem'
                          }}>

                            <span
                              style={{
                                fontSize:'1.1rem'
                              }}
                            >
                              {MEAL_ICONS[meal.meal_type]}
                            </span>

                            <span style={{
                              textTransform:'capitalize'
                            }}>
                              {meal.meal_type}
                            </span>

                          </div>
                        </td>

                        <td>
                          {meal.count}
                        </td>

                        <td>
                          ₹{meal.price}
                        </td>

                        <td style={{
                          color:'var(--teal-400)',
                          fontWeight:700
                        }}>
                          ₹{meal.subtotal}
                        </td>

                      </tr>
                    ))

                  ) : (

                    <tr>

                      <td
                        colSpan="4"
                        style={{
                          textAlign:'center',
                          padding:'2rem',
                          color:'var(--text-muted)'
                        }}
                      >
                        No meals found
                      </td>

                    </tr>
                  )}
                </tbody>
              </table>

              <div
                style={{
                  padding:'1rem',
                  display:'flex',
                  justifyContent:'space-between',
                  alignItems:'center',
                  borderTop:'1px solid var(--border)',
                  background:'rgba(0,201,184,0.03)'
                }}
              >

                <span style={{
                  fontSize:'1rem',
                  fontWeight:700,
                  color:'var(--text-primary)'
                }}>
                  Monthly Total
                </span>

                <span style={{
                  fontSize:'1.3rem',
                  fontWeight:800,
                  color:'var(--teal-400)'
                }}>
                  ₹{report.total_amount || 0}
                </span>

              </div>
            </div>

            {/* SIDE PANEL */}

            <div>

              {/* PROFILE CARD */}

              <div className="card">

                <div style={{
                  fontSize:'0.72rem',
                  fontWeight:700,
                  textTransform:'uppercase',
                  letterSpacing:'0.08em',
                  color:'var(--text-dim)',
                  marginBottom:'0.875rem'
                }}>
                  Your Profile
                </div>

                <div style={{
                  display:'flex',
                  flexDirection:'column',
                  gap:'0.6rem'
                }}>

                  {[
                    {
                      k:'Name',
                      v:user?.name
                    },
                    {
                      k:'Reg No',
                      v:user?.reg_no
                    },
                    {
                      k:'Role',
                      v:user?.role
                    }
                  ].map(row => (

                    <div
                      key={row.k}
                      style={{
                        display:'flex',
                        justifyContent:'space-between',
                        alignItems:'center'
                      }}
                    >

                      <span style={{
                        fontSize:'0.78rem',
                        color:'var(--text-dim)'
                      }}>
                        {row.k}
                      </span>

                      <span style={{
                        fontSize:'0.875rem',
                        fontWeight:600,
                        color:'var(--text-primary)'
                      }}>
                        {row.v}
                      </span>

                    </div>
                  ))}
                </div>
              </div>

              {/* BLOCKED MEALS */}

              <div
                className="report-card"
                style={{marginTop:'1rem'}}
              >

                <div
                  className="report-header"
                  style={{
                    background:
                    'linear-gradient(135deg, rgba(244,63,94,0.1), rgba(244,63,94,0.04))'
                  }}
                >

                  <div style={{
                    fontFamily:'var(--font-display)',
                    fontSize:'1rem',
                    fontWeight:700,
                    color:'var(--text-primary)'
                  }}>
                    🚫 Blocked Meals
                  </div>

                </div>

                <div className="report-meals">

                  {report.blocked_meals?.length ? (

                    report.blocked_meals.map((b, i) => (

                      <div
                        key={i}
                        style={{
                          padding:'0.875rem 0',
                          borderBottom:'1px solid rgba(244,63,94,0.08)',
                          display:'flex',
                          justifyContent:'space-between',
                          alignItems:'center'
                        }}
                      >

                        <div>

                          <div style={{
                            textTransform:'capitalize',
                            fontWeight:600,
                            color:'var(--text-primary)',
                            fontSize:'0.85rem'
                          }}>
                            {MEAL_ICONS[b.meal_type]}
                            {' '}
                            {b.meal_type}
                          </div>

                          <div style={{
                            fontSize:'0.75rem',
                            color:'var(--text-muted)'
                          }}>
                            {b.start_date?.slice(0,10)}
                          </div>

                        </div>

                        <span className="badge badge-rose">
                          Blocked
                        </span>

                      </div>
                    ))

                  ) : (

                    <div
                      className="empty-state"
                      style={{padding:'2rem'}}
                    >

                      <div className="empty-icon">
                        ✅
                      </div>

                      <div className="empty-desc">
                        No blocked meals
                      </div>

                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>

      ) : null}
    </div>
  )
}