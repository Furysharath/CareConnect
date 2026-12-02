
package com.example.backend.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.example.backend.entity.Patient;
import com.example.backend.repository.PatientRepository;

@Service
public class PatientService {

    private final PatientRepository patientRepository;

    public PatientService(PatientRepository patientRepository) {
        this.patientRepository = patientRepository;
    }

    public Patient savePatient(Patient patient) {
        return patientRepository.save(patient);
    }

    public Optional<Patient> findByUsername(String username) {
        return patientRepository.findByUserUsername(username);
    }

    public List<Patient> findAllPatients() {
        return patientRepository.findAllByOrderByIdDesc();
    }

    public Optional<Patient> updatePatient(String username, Patient updatedPatient) {
        return patientRepository.findByUserUsername(username).map(patient -> {
            patient.setDateOfBirth(updatedPatient.getDateOfBirth());
            patient.setGender(updatedPatient.getGender());
            patient.setPhone(updatedPatient.getPhone());
            patient.setAddress(updatedPatient.getAddress());
            patient.setBloodGroup(updatedPatient.getBloodGroup());
            patient.setEmergencyContact(updatedPatient.getEmergencyContact());
            return patientRepository.save(patient);
        });
    }
}
