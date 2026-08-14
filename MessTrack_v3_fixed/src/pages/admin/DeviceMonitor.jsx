import React, { useState } from 'react';
import { getDeviceLiveData } from '../../api/index.js';

export default function DeviceMonitor() {

    const [hostel, setHostel] = useState('BH-1');

    const [loading, setLoading] = useState(false);

    const [records, setRecords] = useState([]);

    const [message, setMessage] = useState('');

    // =====================================
    // FETCH LIVE ESP32 DATA
    // =====================================
    const fetchData = async () => {

        try {

            setLoading(true);

            setMessage('');

            const response =
                await getDeviceLiveData(hostel);

            setRecords(response.data.records);

        } catch (error) {

            setMessage(
                error.response?.data?.message ||
                'Unable to fetch ESP32 data'
            );

        } finally {

            setLoading(false);
        }
    };

    return (

        <div className="p-6 bg-gray-100 min-h-screen">

            <div className="bg-white rounded-xl shadow-lg p-6">

                {/* HEADER */}
                <div className="flex justify-between items-center mb-6">

                    <div>

                        <h1 className="text-2xl font-bold text-gray-800">
                            📡 ESP32 Live Monitor
                        </h1>

                        <p className="text-gray-500 mt-1">
                            View live attendance data from ESP32 devices
                        </p>

                    </div>

                    {/* CONTROLS */}
                    <div className="flex gap-4">

                        <select
                            value={hostel}
                            onChange={(e) =>
                                setHostel(e.target.value)
                            }
                            className="border border-gray-300 p-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            <option>BH-1</option>
                            <option>BH-2</option>
                            <option>BH-3</option>
                            <option>BH-4</option>
                            <option>BH-5</option>
                            <option>BH-6</option>
                            <option>BH-7</option>
                            <option>BH-8</option>
                        </select>

                        <button
                            onClick={fetchData}
                            disabled={loading}
                            className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 transition duration-200"
                        >
                            {
                                loading
                                    ? 'Loading...'
                                    : 'See Data'
                            }
                        </button>

                    </div>

                </div>

                {/* ERROR MESSAGE */}
                {
                    message && (

                        <div className="bg-red-100 border border-red-300 text-red-700 p-3 rounded-lg mb-4">

                            {message}

                        </div>
                    )
                }

                {/* TABLE */}
                <div className="overflow-x-auto">

                    <table className="w-full border-collapse">

                        <thead>

                            <tr className="bg-gray-200 text-left">

                                <th className="p-3 border">
                                    Reg No
                                </th>

                                <th className="p-3 border">
                                    Meal
                                </th>

                                <th className="p-3 border">
                                    Timestamp
                                </th>

                            </tr>

                        </thead>

                        <tbody>

                            {
                                records.length > 0 ? (

                                    records.map((item, index) => (

                                        <tr
                                            key={index}
                                            className="hover:bg-gray-50"
                                        >

                                            <td className="p-3 border">

                                                {item.reg_no}

                                            </td>

                                            <td className="p-3 border capitalize">

                                                {item.meal_type}

                                            </td>

                                            <td className="p-3 border">

                                                {
                                                    new Date(
                                                        item.timestamp * 1000
                                                    ).toLocaleString()
                                                }

                                            </td>

                                        </tr>
                                    ))

                                ) : (

                                    !loading && (

                                        <tr>

                                            <td
                                                colSpan="3"
                                                className="text-center p-6 text-gray-500"
                                            >

                                                No data available

                                            </td>

                                        </tr>
                                    )
                                )
                            }

                        </tbody>

                    </table>

                </div>

            </div>

        </div>
    );
}