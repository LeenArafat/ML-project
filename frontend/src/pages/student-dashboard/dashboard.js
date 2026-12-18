import { API_BASE_URL } from '../../apiConfig';
import { GPACalculator } from "./gpacalculator";
import { SavedMajors } from "./savedmajors";
import { StudyTip } from "./tips";
import { useState, useEffect } from "react";

export function Dashboard() {
    const [myMajors, setMyMajors] = useState([]);

    const savedUser = JSON.parse(localStorage.getItem("user"));
    const studentID =
        savedUser?.studentID || savedUser?.id || savedUser?.userID;

    const token = localStorage.getItem("token");

    useEffect(() => {
        if (!studentID || !token) {
            setMyMajors([]);
            return;
        }

        fetch(
            `${API_BASE_URL}/students/${studentID}/saved-majors`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        )
            .then(async (res) => {
                if (!res.ok) {
                    throw new Error("Failed to load saved majors");
                }
                return res.json();
            })
            .then((data) => {
                setMyMajors(
                    Array.isArray(data.savedMajors)
                        ? data.savedMajors
                        : []
                );
            })
            .catch((error) => {
                console.error("Error fetching saved majors:", error);
            });
    }, [studentID, token]);

    const handleRemoveMajor = async (majorID) => {
        if (!studentID || !token) return;

        try {
            const response = await fetch(
                `${API_BASE_URL}/students/${studentID}/remove-saved-major`,
                {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ majorID })
                }
            );

            if (!response.ok) {
                throw new Error("Failed to remove major");
            }

            setMyMajors((prev) =>
                prev.filter((major) => major.majorID !== majorID)
            );
        } catch (error) {
            console.error("Error removing major:", error);
        }
    };

    return (
        <>
            <div className="container">
                <div className="row">
                    <div className="col-12 col-lg-8 mt-4">
                        <SavedMajors
                            majors={myMajors}
                            onRemove={handleRemoveMajor}
                        />
                        <StudyTip />
                    </div>

                    <div className="col-12 col-lg-4">
                        <GPACalculator />
                    </div>
                </div>
            </div>
        </>
    );
}