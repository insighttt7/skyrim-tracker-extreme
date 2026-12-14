use crate::parse::save::actor::PlayerVitals;
use crate::parse::save::header::Header;
use crate::pyjson;

/// missing vitals must be null even when all six fields are unknown
pub(in crate::parse) fn player_vitals_json(vitals: Option<&PlayerVitals>) -> String {
    let mut out = String::new();
    for (index, key) in ["health", "magicka", "stamina"].iter().enumerate() {
        for maximum in [false, true] {
            out.push(',');
            pyjson::string(&mut out, &format!("{key}{}", if maximum { "Max" } else { "" }));
            out.push(':');
            match vitals {
                Some(v) => out
                    .push_str(&pyjson::float_repr((if maximum { v.maximum[index] } else { v.current[index] }) as f64)),
                None => out.push_str("null"),
            }
        }
    }
    out
}

/// in-game date and time, null if it cannot be read
fn calendar_json(cal: Option<[f64; 5]>) -> String {
    let Some(c) = cal else { return "null".into() };
    if !c.iter().all(|value| value.is_finite()) {
        return "null".into();
    }
    let mut ints = Vec::new();
    for v in &c[..3] {
        match pyjson::round_int(*v) {
            Some(s) => ints.push(s),
            None => return "null".into(),
        }
    }
    format!(
        "{{\"year\":{},\"month\":{},\"day\":{},\"hour\":{},\"daysPassed\":{}}}",
        ints[0],
        ints[1],
        ints[2],
        pyjson::float_repr(pyjson::round6(c[3])),
        pyjson::float_repr(pyjson::round6(c[4]))
    )
}

pub(super) fn write_player(
    out: &mut String,
    header: &Header,
    vitals: Option<&PlayerVitals>,
    calendar: Option<[f64; 5]>,
) -> Result<(), String> {
    let xp =
        pyjson::round_int(header.cur_xp as f64).ok_or_else(|| "cannot convert float NaN to integer".to_string())?;
    let xp_max =
        pyjson::round_int(header.needed_xp as f64).ok_or_else(|| "cannot convert float NaN to integer".to_string())?;

    out.push_str(",\"player\":{\"name\":");
    pyjson::string(out, &header.name);
    out.push_str(&format!(",\"level\":{},\"xp\":{},\"xpMax\":{},\"race\":", header.level, xp, xp_max));
    pyjson::string(out, &header.race_eid);
    out.push_str(&player_vitals_json(vitals));
    out.push_str(&format!(",\"sex\":{},\"location\":", header.sex));
    pyjson::string(out, &header.location);
    out.push_str(",\"playtime\":");
    pyjson::string(out, &header.game_date);
    out.push_str(",\"calendar\":");
    out.push_str(&calendar_json(calendar));
    out.push('}');

    Ok(())
}

#[cfg(test)]
mod tests {
    #[test]
    fn nonfinite_calendar_values_are_null() {
        for index in 0..5 {
            let mut fields = [1.0; 5];
            fields[index] = f64::NAN;
            assert_eq!(super::calendar_json(Some(fields)), "null");
        }
    }
}
