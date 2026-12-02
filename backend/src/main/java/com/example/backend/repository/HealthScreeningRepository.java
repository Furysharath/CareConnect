
package com.example.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.backend.entity.HealthScreening;

public interface HealthScreeningRepository
        extends JpaRepository<HealthScreening, Long> {

    List<HealthScreening> findByPatientUserUsernameOrderByScreeningDateDesc(
            String username);

    List<HealthScreening> findAllByOrderByScreeningDateDesc();

    long countByStatus(String status);

    long countByStatusNot(String status);
}
