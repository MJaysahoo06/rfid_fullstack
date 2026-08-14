import { useState } from 'react'

import {
  FaEye,
  FaEyeSlash
} from 'react-icons/fa'

import {
  changePassword
} from '../../api/index.js'


export default function ChangePassword() {

  const [form, setForm] = useState({

    currentPassword: '',

    newPassword: '',

    confirmPassword: ''
  })

  const [showCurrent, setShowCurrent] =
    useState(false)

  const [showNew, setShowNew] =
    useState(false)

  const [showConfirm, setShowConfirm] =
    useState(false)

  const [message, setMessage] =
    useState('')

  const [error, setError] =
    useState('')

  const [loading, setLoading] =
    useState(false)

  const handleChange = (e) => {

    setForm({

      ...form,

      [e.target.name]:
      e.target.value
    })
  }

  const handleSubmit = async (e) => {

    e.preventDefault()

    setMessage('')

    setError('')

    try {

      setLoading(true)

      const res =
        await changePassword(form)

      setMessage(
        res.data.message
      )

      setForm({

        currentPassword: '',

        newPassword: '',

        confirmPassword: ''
      })

      setTimeout(() => {

        setMessage('')

      }, 3000)

    } catch (err) {

      setError(

        err.response?.data?.message ||

        'Password change failed'
      )

      setTimeout(() => {

        setError('')

      }, 3000)

    } finally {

      setLoading(false)
    }
  }

  return (

    <div className="page-wrap">

      <style>{`

        .password-input-wrap {

          position: relative;

          width: 100%;
        }

        .password-input-wrap input {

          width: 100%;

          padding-right: 45px;
        }

        .password-toggle-btn {

          position: absolute;

          top: 50%;

          right: 12px;

          transform: translateY(-50%);

          border: none;

          background: transparent;

          cursor: pointer;

          color: var(--text-muted);

          display: flex;

          align-items: center;

          justify-content: center;

          font-size: 1rem;
        }

        .password-toggle-btn:hover {

          color: var(--teal-400);
        }

      `}</style>

      <div className="form-card">

        <h1 className="form-title">

          🔐 Change Password

        </h1>

        {
          message && (

            <div className="alert alert-success">

              {message}

            </div>
          )
        }

        {
          error && (

            <div className="alert alert-error">

              {error}

            </div>
          )
        }

        <form onSubmit={handleSubmit}>

          {/* CURRENT PASSWORD */}

          <div className="form-group">

            <label>

              Current Password

            </label>

            <div className="password-input-wrap">

              <input

                type={
                  showCurrent
                    ? 'text'
                    : 'password'
                }

                name="currentPassword"

                value={
                  form.currentPassword
                }

                onChange={handleChange}

                required
              />

              <button

                type="button"

                className="password-toggle-btn"

                onClick={() =>
                  setShowCurrent(
                    !showCurrent
                  )
                }
              >

                {
                  showCurrent
                    ? <FaEyeSlash />
                    : <FaEye />
                }

              </button>

            </div>

          </div>

          {/* NEW PASSWORD */}

          <div className="form-group">

            <label>

              New Password

            </label>

            <div className="password-input-wrap">

              <input

                type={
                  showNew
                    ? 'text'
                    : 'password'
                }

                name="newPassword"

                value={
                  form.newPassword
                }

                onChange={handleChange}

                required
              />

              <button

                type="button"

                className="password-toggle-btn"

                onClick={() =>
                  setShowNew(
                    !showNew
                  )
                }
              >

                {
                  showNew
                    ? <FaEyeSlash />
                    : <FaEye />
                }

              </button>

            </div>

          </div>

          {/* CONFIRM PASSWORD */}

          <div className="form-group">

            <label>

              Re-enter Password

            </label>

            <div className="password-input-wrap">

              <input

                type={
                  showConfirm
                    ? 'text'
                    : 'password'
                }

                name="confirmPassword"

                value={
                  form.confirmPassword
                }

                onChange={handleChange}

                required
              />

              <button

                type="button"

                className="password-toggle-btn"

                onClick={() =>
                  setShowConfirm(
                    !showConfirm
                  )
                }
              >

                {
                  showConfirm
                    ? <FaEyeSlash />
                    : <FaEye />
                }

              </button>

            </div>

          </div>

          <button
            className="btn btn-primary"
            disabled={loading}
          >

            {
              loading
                ? 'Changing...'
                : 'Change Password'
            }

          </button>

        </form>

      </div>

    </div>
  )
}