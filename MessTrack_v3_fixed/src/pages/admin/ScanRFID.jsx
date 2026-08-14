import {

  useState,

  useEffect

} from 'react'

import {

  startEnrollment,

  getScannedRFID,

  writeRFIDCard

} from '../../api/index.js'

const HOSTELS = [

  'BH-1',
  'BH-2',
  'BH-3',
  'BH-4',
  'BH-5',
  'BH-6',
  'BH-7',
  'BH-8',
  'BH-9',
  'BH-10',
  'BH-11',
  'BH-12',
]

export default function ScanRFID() {

  const [hostel, setHostel] =
    useState('BH-1')

  const [uid, setUID] =
    useState('')

  const [regNo, setRegNo] =
    useState('')

  const [loading, setLoading] =
    useState(false)

  const [writing, setWriting] =
    useState(false)

  const [message, setMessage] =
    useState('')

  const handleStartScan = async () => {
    try {
      setLoading(true)
      setUID('')
      setMessage('')
      await startEnrollment(hostel)
      setMessage( 'Waiting for RFID card tap...' )
    } catch (error) {
      setMessage( 'Failed to start enrollment' )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const interval = setInterval(async () => {

      try {
        const device_id = `ESP32_${hostel.replace('-', '')}`
        const response = await getScannedRFID( device_id )
        if ( response.data && response.data !== '' ) {
          setUID( response.data )
          setMessage( 'RFID card scanned successfully' )
        }
      } catch (error) {
        console.log(error)
      }

    }, 2000)

    return () => clearInterval(interval) }, [hostel])

  const handleWrite =
  async () => {

    if (!regNo) {

      setMessage(
        'Enter registration number'
      )

      return
    }

    try {

      setWriting(true)

      setMessage(
        'Tap SAME RFID card again...'
      )

      const response =
      await writeRFIDCard({

        hostel_block:
        hostel,

        reg_no:
        regNo
      })

      setMessage(
        response.data.message
      )

      setUID('')

      setRegNo('')

    } catch (error) {

      setMessage(

        error.response?.data?.message ||

        'RFID write failed'
      )

    } finally {

      setWriting(false)
    }
  }

  return (

    <div>

      {/* HEADER */}
      <div className="page-header anim-in">

        <div className="page-header-left">

          <h1>
            RFID Enrollment
          </h1>

          <p className="subtitle">

            Scan RFID cards and
            assign registration numbers

          </p>

        </div>

      </div>

      {/* CARD */}
      <div
        className="glass-card anim-in anim-delay-1"
        style={{
          maxWidth: '700px',
          margin: '0 auto',
          padding: '2rem'
        }}
      >

        {/* HOSTEL */}
        <div
          style={{
            marginBottom: '1.5rem'
          }}
        >

          <label
            style={{
              display: 'block',
              marginBottom: '0.5rem',
              color: 'var(--text-secondary)',
              fontWeight: 600
            }}
          >

            Hostel Block

          </label>

          <select
            value={hostel}
            onChange={(e) =>
              setHostel(
                e.target.value
              )
            }
            className="search-input-mini"
            style={{
              width: '100%',
              padding: '0.9rem'
            }}
          >

            {HOSTELS.map(h => (

              <option key={h}>
                {h}
              </option>

            ))}

          </select>
        </div>

        {/* START BUTTON */}
        <button
          onClick={handleStartScan}
          disabled={loading}
          className="btn btn-primary"
          style={{
            width: '100%',
            marginBottom: '2rem'
          }}
        >

          {

            loading

            ? 'Starting...'

            : '📡 Start RFID Scan'
          }

        </button>

        {/* UID DISPLAY */}
        <div
          style={{
            marginBottom: '1.5rem'
          }}
        >

          <label
            style={{
              display: 'block',
              marginBottom: '0.5rem',
              color: 'var(--text-secondary)',
              fontWeight: 600
            }}
          >

            Scanned RFID UID

          </label>

          <input
            value={uid}
            readOnly
            placeholder="Waiting for scan..."
            className="search-input-mini"
            style={{
              width: '100%',
              padding: '0.9rem',
              fontFamily: 'monospace',
              letterSpacing: '0.05em'
            }}
          />
        </div>

        {/* REG NO */}
        <div
          style={{
            marginBottom: '2rem'
          }}
        >

          <label
            style={{
              display: 'block',
              marginBottom: '0.5rem',
              color: 'var(--text-secondary)',
              fontWeight: 600
            }}
          >

            Registration Number

          </label>

          <input
            value={regNo}
            onChange={(e) =>
              setRegNo(
                e.target.value
              )
            }
            placeholder="2241019071"
            className="search-input-mini"
            style={{
              width: '100%',
              padding: '0.9rem'
            }}
          />
        </div>

        {/* WRITE BUTTON */}
        <button
          onClick={handleWrite}
          disabled={writing}
          className="btn btn-success"
          style={{
            width: '100%'
          }}
        >

          {

            writing

            ? 'Writing RFID...'

            : '✍️ Write RFID'
          }

        </button>

        {/* MESSAGE */}
        {

          message && (

            <div
              className="alert alert-info"
              style={{
                marginTop: '1.5rem'
              }}
            >

              {message}

            </div>
          )
        }

      </div>
    </div>
  )
}